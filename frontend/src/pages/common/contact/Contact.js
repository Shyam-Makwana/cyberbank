import React, { useState } from "react";
import { collection, addDoc } from "firebase/firestore";
import { db } from "./firebase";
import "./style.css";

const Contact = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loader, setLoader] = useState(false);
  const [submissionStatus, setSubmissionStatus] = useState(null); // New state for the submission status

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoader(true);
    setSubmissionStatus(null); // Reset the submission status on new submission

    try {
      await addDoc(collection(db, "contacts"), {
        name: name,
        email: email,
        message: message,
      });
      setSubmissionStatus(
        " ✅ Your message has been submitted. We'll contact you shortly!!"
      );
      // Reset the form fields
      setName("");
      setEmail("");
      setMessage("");
    } catch (error) {
      setSubmissionStatus("Error submitting message: " + error.message);
    }

    setLoader(false);
  };

  return (
    <>
      <form className="form" onSubmit={handleSubmit}>
        <h1>Contact Us 🤳</h1>

        <label>Name</label>
        <input
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <label>Email</label>
        <input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label>Message</label>
        <textarea
          placeholder="Tell us your issue"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
        ></textarea>

        <button
          type="submit"
          style={{ background: loader ? "#ccc" : " rgb(153, 0, 0)" }}
          disabled={loader}
        >
          {loader ? "Submitting..." : "Submit"}
        </button>
      </form>
      {submissionStatus && (
        <div className="submissionStatus">{submissionStatus}</div>
      )}
    </>
  );
};

export default Contact;
