"""MongoDB-compatible database layer with automatic persistent JSON fallback.

When MONGO_URI is configured and reachable, all operations go directly to MongoDB
via PyMongo with proper indexes. When MONGO_URI is empty or unreachable (e.g., local
demo environments without MongoDB installed), operations transparently persist to a
thread-safe local JSON document store with the exact same collection structure.
"""

from __future__ import annotations

import copy
import json
import os
import threading
from typing import Any, Dict, Iterable, List, Optional

from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.errors import PyMongoError

from app.core.config import get_settings
from app.core.logging_config import logger

COLLECTIONS = [
    "users",
    "workouts",
    "squads",
    "missions",
    "activity_history",
    "achievements",
]


def _matches(doc: Dict[str, Any], query: Dict[str, Any]) -> bool:
    if not query:
        return True
    for key, expected in query.items():
        if key == "$or":
            if not any(_matches(doc, sub) for sub in expected):
                return False
            continue
        actual = doc.get(key)
        if isinstance(expected, dict):
            for op, val in expected.items():
                if op == "$in" and actual not in val:
                    return False
                if op == "$ne" and actual == val:
                    return False
                if op == "$gte" and (actual is None or actual < val):
                    return False
                if op == "$lte" and (actual is None or actual > val):
                    return False
                if op == "$gt" and (actual is None or actual <= val):
                    return False
                if op == "$lt" and (actual is None or actual >= val):
                    return False
        elif isinstance(actual, list):
            # Support MongoDB array-contains semantics
            if expected not in actual and actual != expected:
                return False
        else:
            if actual != expected:
                return False
    return True


class LocalCollection:
    """Thread-safe JSON-backed collection mimicking PyMongo's core API."""

    def __init__(self, store: "LocalJSONDatabase", name: str):
        self._store = store
        self._name = name

    def find_one(self, query: Dict[str, Any], sort: Optional[List[tuple]] = None) -> Optional[Dict[str, Any]]:
        results = self.find(query, sort=sort, limit=1)
        return results[0] if results else None

    def find(
        self,
        query: Optional[Dict[str, Any]] = None,
        sort: Optional[List[tuple]] = None,
        limit: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        with self._store._lock:
            docs = [
                copy.deepcopy(d)
                for d in self._store._data.get(self._name, [])
                if _matches(d, query or {})
            ]
        if sort:
            for field, direction in reversed(sort):
                docs.sort(
                    key=lambda x: (x.get(field) is None, x.get(field) or ""),
                    reverse=(direction == DESCENDING),
                )
        if limit is not None:
            docs = docs[:limit]
        return docs

    def insert_one(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        with self._store._lock:
            clean = copy.deepcopy(doc)
            clean.pop("_id", None)
            self._store._data.setdefault(self._name, []).append(clean)
            self._store._persist()
        return clean

    def insert_many(self, docs: Iterable[Dict[str, Any]]) -> None:
        with self._store._lock:
            bucket = self._store._data.setdefault(self._name, [])
            for doc in docs:
                clean = copy.deepcopy(doc)
                clean.pop("_id", None)
                bucket.append(clean)
            self._store._persist()

    def update_one(self, query: Dict[str, Any], update: Dict[str, Any], upsert: bool = False) -> bool:
        with self._store._lock:
            bucket = self._store._data.setdefault(self._name, [])
            for doc in bucket:
                if _matches(doc, query):
                    self._apply_update(doc, update)
                    self._store._persist()
                    return True
            if upsert:
                new_doc = {k: v for k, v in query.items() if not k.startswith("$")}
                self._apply_update(new_doc, update)
                bucket.append(new_doc)
                self._store._persist()
                return True
        return False

    def delete_many(self, query: Dict[str, Any]) -> int:
        with self._store._lock:
            bucket = self._store._data.get(self._name, [])
            kept = [d for d in bucket if not _matches(d, query)]
            removed = len(bucket) - len(kept)
            self._store._data[self._name] = kept
            self._store._persist()
            return removed

    def count_documents(self, query: Dict[str, Any]) -> int:
        with self._store._lock:
            return sum(1 for d in self._store._data.get(self._name, []) if _matches(d, query))

    @staticmethod
    def _apply_update(doc: Dict[str, Any], update: Dict[str, Any]) -> None:
        if "$set" in update:
            for k, v in update["$set"].items():
                doc[k] = copy.deepcopy(v)
        if "$inc" in update:
            for k, v in update["$inc"].items():
                doc[k] = doc.get(k, 0) + v
        if "$push" in update:
            for k, v in update["$push"].items():
                doc.setdefault(k, []).append(copy.deepcopy(v))
        if "$addToSet" in update:
            for k, v in update["$addToSet"].items():
                arr = doc.setdefault(k, [])
                if v not in arr:
                    arr.append(copy.deepcopy(v))


class LocalJSONDatabase:
    def __init__(self, path: str):
        self.path = path
        self._lock = threading.RLock()
        self._data: Dict[str, List[Dict[str, Any]]] = {name: [] for name in COLLECTIONS}
        self._load()

    def _load(self) -> None:
        if os.path.exists(self.path):
            try:
                with open(self.path, "r", encoding="utf-8") as f:
                    loaded = json.load(f)
                for name in COLLECTIONS:
                    self._data[name] = loaded.get(name, [])
                logger.info("Loaded local JSON store from %s", self.path)
            except Exception as exc:
                logger.warning("Failed to load local JSON store (%s); starting fresh", exc)
        else:
            self._persist()

    def _persist(self) -> None:
        os.makedirs(os.path.dirname(self.path), exist_ok=True)
        tmp_path = f"{self.path}.tmp"
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(self._data, f, indent=2, default=str)
        os.replace(tmp_path, self.path)

    def collection(self, name: str) -> LocalCollection:
        return LocalCollection(self, name)


class MongoCollectionAdapter:
    """Thin adapter normalizing PyMongo collection calls to strip internal _id."""

    def __init__(self, col):
        self._col = col

    @staticmethod
    def _clean(doc: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        if doc is None:
            return None
        doc.pop("_id", None)
        return doc

    def find_one(self, query: Dict[str, Any], sort: Optional[List[tuple]] = None) -> Optional[Dict[str, Any]]:
        return self._clean(self._col.find_one(query, {"_id": 0}, sort=sort))

    def find(
        self,
        query: Optional[Dict[str, Any]] = None,
        sort: Optional[List[tuple]] = None,
        limit: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        cursor = self._col.find(query or {}, {"_id": 0})
        if sort:
            cursor = cursor.sort(sort)
        if limit is not None:
            cursor = cursor.limit(limit)
        return list(cursor)

    def insert_one(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        payload = copy.deepcopy(doc)
        self._col.insert_one(payload)
        payload.pop("_id", None)
        return payload

    def insert_many(self, docs: Iterable[Dict[str, Any]]) -> None:
        payloads = [copy.deepcopy(d) for d in docs]
        if payloads:
            self._col.insert_many(payloads)

    def update_one(self, query: Dict[str, Any], update: Dict[str, Any], upsert: bool = False) -> bool:
        res = self._col.update_one(query, update, upsert=upsert)
        return bool(res.matched_count or res.upserted_id)

    def delete_many(self, query: Dict[str, Any]) -> int:
        res = self._col.delete_many(query)
        return int(res.deleted_count)

    def count_documents(self, query: Dict[str, Any]) -> int:
        return int(self._col.count_documents(query))


class DatabaseManager:
    def __init__(self):
        self.mode: str = "local_json"
        self.mongo_client: Optional[MongoClient] = None
        self._mongo_db = None
        self._local_db: Optional[LocalJSONDatabase] = None

    def connect(self) -> None:
        settings = get_settings()
        if settings.MONGO_URI:
            try:
                client = MongoClient(settings.MONGO_URI, serverSelectionTimeoutMS=3000)
                client.admin.command("ping")
                self.mongo_client = client
                self._mongo_db = client[settings.MONGO_DB_NAME]
                self.mode = "mongodb"
                self._ensure_indexes()
                logger.info("Connected to MongoDB database '%s'", settings.MONGO_DB_NAME)
                return
            except PyMongoError as exc:
                logger.warning(
                    "MongoDB unavailable (%s). Falling back to persistent local JSON store.",
                    exc,
                )
        self._local_db = LocalJSONDatabase(settings.LOCAL_DB_PATH)
        self.mode = "local_json"
        logger.info("Using persistent local JSON store at %s", settings.LOCAL_DB_PATH)

    def _ensure_indexes(self) -> None:
        if self._mongo_db is None:
            return
        self._mongo_db["users"].create_index([("user_id", ASCENDING)], unique=True)
        self._mongo_db["workouts"].create_index([("workout_id", ASCENDING)], unique=True)
        self._mongo_db["workouts"].create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
        self._mongo_db["squads"].create_index([("squad_id", ASCENDING)], unique=True)
        self._mongo_db["squads"].create_index([("join_code", ASCENDING)], unique=True)
        self._mongo_db["missions"].create_index([("mission_id", ASCENDING)], unique=True)
        self._mongo_db["missions"].create_index([("squad_id", ASCENDING)])
        self._mongo_db["activity_history"].create_index([("activity_id", ASCENDING)], unique=True)
        self._mongo_db["activity_history"].create_index([("user_id", ASCENDING), ("activity_date", DESCENDING)])
        self._mongo_db["achievements"].create_index([("achievement_id", ASCENDING)], unique=True)
        self._mongo_db["achievements"].create_index([("user_id", ASCENDING)])

    def close(self) -> None:
        if self.mongo_client is not None:
            self.mongo_client.close()
            self.mongo_client = None

    def get_collection(self, name: str):
        if self.mode == "mongodb" and self._mongo_db is not None:
            return MongoCollectionAdapter(self._mongo_db[name])
        if self._local_db is None:
            self._local_db = LocalJSONDatabase(get_settings().LOCAL_DB_PATH)
        return self._local_db.collection(name)


db = DatabaseManager()
