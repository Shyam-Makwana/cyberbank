print("wow")
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
import os
from dotenv import load_dotenv

load_dotenv()
host = os.getenv("DB_HOST")
user = os.getenv("DB_USERNAME")
passwd = os.getenv("DB_PASSWORD")
db_name = os.getenv("DB_NAME")
engine = create_engine(f'mysql://{user}:{passwd}@{host}:3306/{db_name}',
                    echo = True)
session = None
def get_session():
    global session
    if session is None:
        with Session(engine) as s:
            session = s
    return session
