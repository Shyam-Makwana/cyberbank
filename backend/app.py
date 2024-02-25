from flask import Flask, jsonify
from flask_cors import CORS
import MySQLdb
import os
from views.auth import auth_bp
from views.customer import customer_bp

from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

# Load configurations
app.config.from_object("config.ProductionConfig")


@app.route("/", methods=["GET"])
def index():
    # Connect to the database
    connection = MySQLdb.connect(
        host=os.getenv("DB_HOST"),
        user=os.getenv("DB_USERNAME"),
        passwd=os.getenv("DB_PASSWORD"),
        db=os.getenv("DB_NAME"),
        autocommit=True,
        ssl_mode="VERIFY_IDENTITY",
        ssl={"ca": os.getenv("CA_CERT_PATH")},
    )

    try:
        # Create a cursor to interact with the database
        cursor = connection.cursor()

        # Execute "SHOW TABLES" query
        cursor.execute("SHOW TABLES")

        # Fetch all the rows
        tables = cursor.fetchall()

        # Print out the tables
        print("Tables in the database:")
        for table in tables:
            print(table[0])

    except MySQLdb.Error as e:
        print("MySQL Error:", e)

    finally:
        # Close the cursor and connection
        cursor.close()
        connection.close()

    return jsonify({"message": "Hello from the index page! Table name: " + table[0]})


app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(customer_bp, url_prefix="/api/customer")

if __name__ == "__main__":
    app.run(debug=True)
