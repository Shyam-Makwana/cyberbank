import React from "react";
import styles from "./About.module.css"; // Ensure this path is correct for your project structure
import { Link } from "react-router-dom";

const About = () => {
  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>About CyberBank</h1>
      <p className={styles.paragraph}>
        CyberBank is a cutting-edge financial institution that provides secure,
        innovative banking solutions for the digital age. Our mission is to
        empower customers to manage their finances with ease and confidence,
        offering a wide range of products from digital checking and savings
        accounts to advanced investment platforms.
      </p>
      <p className={styles.paragraph}>
        With a commitment to reliability and customer satisfaction, CyberBank
        has been at the forefront of online banking technology, constantly
        evolving to meet the needs of our customers. Whether you’re looking for
        a simple way to manage daily transactions or seeking comprehensive
        financial advice, CyberBank is here to serve you.
      </p>
      <p className={styles.paragraph}>
        Join us and experience the future of banking today. CyberBank - Your
        Trusted Partner in Digital Finance.
      </p>
      <p className={styles.paragraph}>
        For more details{" "}
        <Link to="/contact" className={styles.link}>
          Contact us
        </Link>
        , We'll get in touch with as fast as possible
      </p>
    </div>
  );
};

export default About;
