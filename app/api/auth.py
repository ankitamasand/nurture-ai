"""Accounts: sign up, log in, log out and who am I. 
Passwords are hased with brcypt. A signed-in browser holds a random token in an HttpOnly
cookie (JavaScript can't read it, so an XSS bug can't steal it); the database keeps its hash.
"""

import hashlib
import secrets
from datetime import timedelta
from typing import Optional

import bcrypt
from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import AuthSession, User, utcnow

router = APIRouter(prefix="/auth", tags=["auth"])

COOKIE = "abbit_session"
SESSION_DAYS = 30
# Checked when the email is unknown, so "no such account" takes as long as "wrong password"
# and the timing doesn't reveal which emails have accounts
_DUMMY_HASH = bcrypt.hashpw(b"not-a-real-password", bcrypt.gensalt())

class SignupBody(BaseModel):
  email: EmailStr
  password: str = Field(min_length=8, max_length=72) #bcrypt only reads the first 72 bytes

class LoginBody(BaseModel):
  email: EmailStr
  password: str = Field(max_length=72)

class UserOut(BaseModel):
  model_config = ConfigDict(from_attributes=True) # build it straight from the User row
  id: int
  email: str

def _hash_token(token: str) -> str:
  return hashlib.sha256(token.encode()).hexdigest()

def _start_session(db: Session, user: User, response: Response) -> None:
  token = secrets.token_urlsafe(32)
  db.add(AuthSession(token_hash=_hash_token(token), user_id=user.id,
                     expires_at=utcnow() + timedelta(days=SESSION_DAYS)))
  db.commit()
  response.set_cookie(
    COOKIE, token,
    max_age=SESSION_DAYS * 24 * 3600,
    httponly=True, # not readable from JavaScript
    samesite="lax", # not sent on cross-site POSTs: basic CSRF protection
    secure=False # True once the app is served over https
  )

def current_user(token: Optional[str] = Cookie(default=None, alias=COOKIE),
                  db: Session = Depends(get_db)) -> User:
  """Dependency for every endpoint that needs a signed-in parent."""
  if not token:
    raise HTTPException(401, "Not signed in")
  session = db.get(AuthSession, _hash_token(token))
  if session is None or session.expires_at < utcnow():
    raise HTTPException(401, "Your session has ended. Please sign in again.")
  return db.get(User, session.user_id)

@router.post("/signup", response_model=UserOut, status_code=201)
def signup(body: SignupBody, response: Response, db: Session = Depends(get_db)):
  email = body.email.lower()
  if len(body.password.encode()) > 72:
    raise HTTPException(422, "Password is too long")
  if db.scalar(select(User).where(User.email == email)):
    raise HTTPException(409, "An account with this email already exists")
  user = User(email=email, password_hash=bcrypt.hashpw(body.password.encode(), bcrypt.gensalt()).decode())
  db.add(user)
  db.commit()
  _start_session(db, user, response) # signed in straight away
  return user

@router.post("/login", response_model=UserOut)
def login(body: LoginBody, response: Response, db: Session = Depends(get_db)):
  user = db.scalar(select(User).where(User.email == body.email.lower()))
  stored = user.password_hash.encode() if user else _DUMMY_HASH
  # same message for both cases: don't tell a stranger which emails have accounts
  if not bcrypt.checkpw(body.password.encode(), stored) or user is None:
    raise HTTPException(401, "Wrong email or password")
  _start_session(db, user, response)

@router.post("/logout", status_code=204)
def logout(response: Response, token: Optional[str] = Cookie(default=None, alias=COOKIE),
           db: Session = Depends(get_db)):
  if token:
    db.execute(delete(AuthSession).where(AuthSession.token_hash == _hash_token(token)))
    db.commit()

  response.delete_cookie(COOKIE)

@router.get("/me", response_model=UserOut)
def me(user: User = Depends(current_user)):
  return user
  

