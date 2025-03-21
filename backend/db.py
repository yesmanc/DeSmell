import os
from pymongo import MongoClient

MONGO_URL = os.getenv('MONGO_URL')
MONGO_DB = os.getenv('MONGO_DB')
MONGO_COLLECTION = os.getenv('MONGO_COLLECTION')

def save_metrics(data):
    if not (MONGO_URL and MONGO_DB and MONGO_COLLECTION):
        raise Exception("Could not load env variables")

    client = MongoClient(MONGO_URL)
    collection = client[MONGO_DB][MONGO_COLLECTION]

    collection.drop()

    collection.insert_many(data)

def save_raw_metrics(data):
    if not (MONGO_URL and MONGO_DB):
        raise Exception("Could not load env variables")

    client = MongoClient(MONGO_URL)
    collection = client[MONGO_DB]["raw_metrics"]

    collection.insert_one(data)


def get_metrics_docs():
    if not (MONGO_URL and MONGO_DB and MONGO_COLLECTION):
        raise Exception("Could not load env variables")

    client = MongoClient(MONGO_URL)
    collection = client[MONGO_DB][MONGO_COLLECTION]

    pipeline = [
        {"$group": {
            "_id": {
                "symbol": "$symbol"
            },
            "count": {
                "$sum": 1 
            }
        }},
        {"$sort": {
            "count": -1
        }},
        {"$limit": 5},
        {"$project": {
            "_id": 0,
            "name": "$_id.symbol",
            "count": "$count"
        }}
    ]

    cursor = collection.aggregate(pipeline)

    return list(cursor)

def get_modules_problems(n = 5):
    if not (MONGO_URL and MONGO_DB and MONGO_COLLECTION):
        raise Exception("Could not load env variables")

    client = MongoClient(MONGO_URL)
    collection = client[MONGO_DB][MONGO_COLLECTION]

    pipeline = [
        {"$group": {
            "_id": {
                "path": "$path"
            },
            "count": {
                "$sum": 1 
            }
        }},
        {"$sort": {
            "count": -1
        }},
        {"$limit": n},
        {"$project": {
            "_id": 0,
            "module": "$_id.path",
            "count": "$count"
        }}
    ]

    cursor = collection.aggregate(pipeline)
    return list(cursor)




