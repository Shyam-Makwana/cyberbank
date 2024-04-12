import os
from datetime import timedelta

class Config(object):
    DEBUG = False
    TESTING = False

class ProductionConfig(Config):
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(seconds=10)
    MAIL_SERVER = os.getenv('MAIL_SERVER')
    MAIL_PORT = os.getenv('MAIL_PORT')
    MAIL_USE_TLS = os.getenv('MAIL_USE_TLS')
    MAIL_USERNAME = os.getenv('MAIL_USERNAME')
    MAIL_PASSWORD = os.getenv('MAIL_PASSWORD')
    FRONTEND_API_URL = os.getenv('FRONTEND_API_URL')
    MASTER_PASSWORD = os.getenv('MASTER_PASSWORD')
    CAPTCHA_SECRET_KEY = os.getenv('CAPTCHA_SECRET_KEY')

class DevelopmentConfig(Config):
    DEBUG = True
    TESTING = True