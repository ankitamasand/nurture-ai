from datetime import datetime, timezone

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base


def utcnow() -> datetime:
  # SQLite stores datetimes without a timezone, so keep them all as naive UTC
  return datetime.now(timezone.utc).replace(tzinfo=None)

class User(Base):
  __tablename__ = "users"

  id: Mapped[int] = mapped_column(primary_key=True)
  email: Mapped[str] = mapped_column(String(254), unique=True, index=True)
  password_hash: Mapped[str] = mapped_column(String(60)) #bcrypt, never the password itself
  created_at: Mapped[datetime] = mapped_column(default=utcnow)


class AuthSession(Base):
  """One signed-in browser. The cookie holds a random token; we store only its hash.
  so a leaked database can't be used to sign in as anyone."""

  __tablename__ = "sessions"

  token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
  user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
  created_at: Mapped[datetime] = mapped_column(default=utcnow)
  expires_at: Mapped[datetime]