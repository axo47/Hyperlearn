// MongoDB runs this once, when it starts with an empty data volume. The API connects as this user
// rather than as root, so that it can only touch its own database.
db.getSiblingDB("admin").createUser({
  user: "easylearn", // the same name as in app/db/client.py
  pwd: process.env.MONGODB_PASSWORD,
  roles: [{ role: "readWrite", db: "easylearn" }],
});
