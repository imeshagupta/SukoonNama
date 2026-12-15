import React, { useEffect, useState } from "react";
import { collection, getDocs, query, orderBy, where } from "firebase/firestore";
import { db } from "../firebase/firebase";
import styles from "../styles/Testimonials.module.css";
import TestimonialsForm from "./TestimonialsForm";
import { Helmet } from "react-helmet-async";
import { FaTimes } from "react-icons/fa";

const Testimonials = () => {
  const [testimonials, setTestimonials] = useState([]);
  const [showForm, setShowForm] = useState(false);

  const fetchTestimonials = async () => {
    try {
      const q = query(
        collection(db, "testimonials"),
        where("approved", "==", true),
        orderBy("createdAt", "desc")
      );
      const snapshot = await getDocs(q);
      const fetched = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setTestimonials(fetched);
    } catch (err) {
      try {
        const q2 = query(collection(db, "testimonials"), orderBy("createdAt", "desc"));
        const snapshot2 = await getDocs(q2);
        const fetched = snapshot2.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .filter((t) => t.approved === true);
        setTestimonials(fetched);
      } catch (e) {
        setTestimonials([]);
      }
    }
  };

  useEffect(() => {
    fetchTestimonials();
  }, []);

  useEffect(() => {
    if (showForm) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [showForm]);

  return (
    <section className={styles.testimonials}>
      <Helmet>
        <title>Testimonials | SukoonNama</title>
        <meta name="description" content="Read what people say about SukoonNama - shayari and jazbaat by Esha Gupta." />
      </Helmet>
      <div className={styles.container}>
        <h2 className={styles.heading}>पाठकों की राय</h2>
        <div className={styles.headerRow}>
          <p className={styles.intro}>Dil se nikle shukriya... If SukoonNama touched your heart, do share your words.</p>
          <button className={styles.addBtn} onClick={() => setShowForm(true)}>
            Write a Testimonial
          </button>
        </div>
        <div className={styles.grid}>
          {testimonials.map((item, index) => (
            <article key={item.id || index} className={styles.card}>
              <p className={styles.feedback}>"{item.message || item.feedback}"</p>
              <p className={styles.name}>- {item.name}</p>
            </article>
          ))}
        </div>
      </div>
      {showForm && (
        <div className={styles.modalBackdrop} onClick={() => setShowForm(false)}>
          <div className={styles.modal} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <button className={styles.modalClose} onClick={() => setShowForm(false)} aria-label="Close">
              <FaTimes />
            </button>
            <TestimonialsForm
              onSubmitted={() => {
                fetchTestimonials();
                setShowForm(false);
              }}
            />
          </div>
        </div>
      )}
    </section>
  );
};

export default Testimonials;
