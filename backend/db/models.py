from typing import List
from typing import Optional
import enum
from uuid import UUID, uuid4
from sqlalchemy import Integer, String, DateTime, ForeignKey, Double, Date, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, DeclarativeBase
from db import engine
import datetime

def create_tables():
    Base.metadata.create_all(bind=engine)

class Base(DeclarativeBase):
    pass

class Role(enum.Enum):
    CUSTOMER = 1
    INTERNAL_EMPLOYEE = 2
    MERCHANT = 3
    ADMIN = 4

class AccountType(enum.Enum):
    CHECKINGS = 1
    SAVINGS = 2

class TransactionStatus(enum.Enum):
    IN_PROGRESS = 1
    SUCCESS = 2
    REJECT = 3

class TransactionType(enum.Enum):
    CREDIT = 1
    DEBIT = 2
    INTERNAL = 3

class User(Base):
    __tablename__ = "users"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    email_id: Mapped[str] = mapped_column(String(100), unique=True)
    password_hash: Mapped[str] = mapped_column(String(100), unique=True)
    first_name: Mapped[str] = mapped_column(String(30))
    last_name: Mapped[str] = mapped_column(String(30))
    role: Mapped[Role]
    city: Mapped[str] = mapped_column(String(15))
    state: Mapped[str] = mapped_column(String(15))
    zip_code: Mapped[str] = mapped_column(String(5))
    address: Mapped[str] = mapped_column(String(150))
    pii_id: Mapped[str] = mapped_column(String(30))
    pii_type: Mapped[str] = mapped_column(String(30))
    mobile_no: Mapped[str] = mapped_column(Integer, unique=True)
    dob: Mapped[datetime.date] = mapped_column(Date)
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)

    def __repr__(self) -> str:
        return f"User (id={self.id})"

    def serialize(self):
        return {
            "user_id": self.id,
            "email_id": self.email_id,
            "password_hash": self.password_hash,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "role": self.role,
            "city": self.city,
            "state": self.state,
            "zip_code": self.zip_code,
            "address": self.address,
            # avoid sending the following sensitve data to FE client
            # "pii_id": self.pii_id,
            # "pii_type": self.pii_type,
            "mobile_no": self.mobile_no,
            "dob": self.dob
        }

class Account(Base):
    __tablename__ = "accounts"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    type: Mapped[AccountType]
    balance: Mapped[float] = mapped_column(Double)
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    __table_args__ = (UniqueConstraint('user_id', 'type', name='user_id_type_unique_index'),)
    
    def __repr__(self) -> str:
        return f"Account (id={self.id})"

    def serialize(self):
        return {
            "account_id": self.id,
            "user_id": self.user_id,
            "account_type": self.type,
            "balance": self.balance,
        }

class Transaction(Base):
    __tablename__ = "transactions"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    from_acc: Mapped[UUID] = mapped_column(ForeignKey("accounts.id"))
    to_acc: Mapped[UUID] = mapped_column(ForeignKey("accounts.id"))
    type: Mapped[TransactionType]
    amount: Mapped[float] = mapped_column(Double)
    status: Mapped[TransactionStatus]
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)

    def __repr__(self) -> str:
        return f"Transaction (id={self.id}, from_acc={self.from_acc}, to_acc={self.to_acc}, amount={self.amount}, status={self.status}, type={self.type})"

    def serialize(self):
        return {
            "transaction_id": self.id,
            "from_user": self.from_user,
            "to_user": self.to_user,
            "amount": self.amount,
            "status": self.status,
        }
