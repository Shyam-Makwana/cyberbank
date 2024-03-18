from typing import List
from typing import Optional
import enum
from uuid import UUID, uuid4
from sqlalchemy import Integer, String, DateTime, ForeignKey, Double, Date, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, DeclarativeBase, Query
from db import engine
import datetime
from dataclasses import dataclass

def create_tables():
    Base.metadata.create_all(bind=engine)
    # pass

class Base(DeclarativeBase):
    pass

class Role(str, enum.Enum):
    CUSTOMER = "CUSTOMER"
    INTERNAL_EMPLOYEE = "INTERNAL_EMPLOYEE"
    MERCHANT = "MERCHANT"
    ADMIN = "ADMIN"
    MANAGER = "MANAGER"

class AccountType(str, enum.Enum):
    CHECKING = "CHECKING"
    SAVINGS = "SAVINGS"
    MERCHANT = "MERCHANT"

class TransactionStatus(str, enum.Enum):
    IN_REVIEW = "IN_REVIEW"
    SUCCESS = "SUCCESS"
    REJECT = "REJECT"

class TransactionType(str, enum.Enum):
    CREDIT = "CREDIT"
    DEBIT = "DEBIT"
    INTERNAL = "INTERNAL"

@dataclass
class User(Base):
    __tablename__ = "users"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    email_id: Mapped[str] = mapped_column(String(100), unique=True)
    password_hash: Mapped[str] = mapped_column(String(500), unique=True)
    first_name: Mapped[str] = mapped_column(String(30))
    last_name: Mapped[str] = mapped_column(String(30))
    role: Mapped[Role]
    city: Mapped[str] = mapped_column(String(15))
    state: Mapped[str] = mapped_column(String(15))
    zip_code: Mapped[str] = mapped_column(String(5))
    address: Mapped[str] = mapped_column(String(150))
    pii_id: Mapped[str] = mapped_column(String(30))
    pii_type: Mapped[str] = mapped_column(String(30))
    mobile_no: Mapped[str] = mapped_column(String(12), unique=True)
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

@dataclass
class Account(Base):
    __tablename__ = "accounts"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    type: Mapped[AccountType]
    balance: Mapped[float] = mapped_column(Double)
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    __table_args__ = (UniqueConstraint('user_id', 'type', name='user_id_type_unique_index'),)
    
    def __repr__(self) -> str:
        return f"Account (id={self.id}, balance={self.balance}, account_type={self.type})"

    def serialize(self):
        return {
            "account_id": self.id,
            "user_id": self.user_id,
            "account_type": self.type,
            "balance": self.balance,
        }

@dataclass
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

@dataclass
class Merchant(Base):
    __tablename__ = "merchants"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    organization: Mapped[str] = mapped_column(String(50))
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)

    def __repr__(self) -> str:
        return f"Merchat (id={self.id}, user_id={self.user_id}, org={self.organization})"

@dataclass
class OTP(Base):
    __tablename__ = "otps"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    otp: Mapped[str] = mapped_column(String(50))
    created_at: Mapped[datetime.time] = mapped_column(DateTime, default=datetime.datetime.utcnow)
    deleted_at: Mapped[datetime.time] = mapped_column(DateTime, default=None)


    def __repr__(self) -> str:
        return f"OTP (id={self.id}, user_id={self.user_id}, otp={self.otp}, deleted_at={self.deleted_at})"

class QueryWithSoftDelete(Query):
    def __new__(cls, *args, **kwargs):
        obj = super(QueryWithSoftDelete, cls).__new__(cls)
        with_deleted = kwargs.pop('_with_deleted', False)
        if len(args) > 0:
            super(QueryWithSoftDelete, obj).__init__(*args, **kwargs)
            return obj.filter_by(deleted=False) if not with_deleted else obj
        return obj

    def __init__(self, *args, **kwargs):
        pass

    def with_deleted(self):
        return self.__class__(self._only_full_mapper_zero('get'),
                              session=db.session(), _with_deleted=True)