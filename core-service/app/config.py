import os

JWT_SECRET = os.getenv("JWT_SECRET", "dev-secret-ganti-di-env")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "1440"))
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:////app/data/setarasehat.db")
