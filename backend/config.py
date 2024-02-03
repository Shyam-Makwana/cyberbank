class Config(object):
    DEBUG = False
    TESTING = False
    SECRET_KEY = 'your_secret_key_here'
    SOME_OTHER_CONFIG = 'some_value'

class ProductionConfig(Config):
    DATABASE_URI = 'mysql://user@localhost/foo'

class DevelopmentConfig(Config):
    DEBUG = True
    DATABASE_URI = 'sqlite:///development.db'
    SOME_OTHER_CONFIG = 'development_value'