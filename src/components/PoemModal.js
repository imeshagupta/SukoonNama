import React, { useEffect, useState } from "react";
import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "../firebase/firebase";
import styles from "../styles/PoemModal.module.css";
import {
  FaTimes,
  FaShareAlt,
  FaCopy,
  FaHeart,
  FaArrowRight,
  FaComment,
} from "react-icons/fa";

const PoemModal = ({ poem, onClose, onLike, allPoems, onSelect }) => {
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [commentError, setCommentError] = useState("");
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEsc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "auto";
    };
  }, [onClose]);

  useEffect(() => {
    const fetchComments = async () => {
      setCommentsLoading(true);
      setCommentError("");
      setText("");
      try {
        const q = query(
          collection(db, "poems", poem.id, "comments"),
          orderBy("createdAt", "desc")
        );
        const snap = await getDocs(q);
        setComments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        try {
          const snap = await getDocs(collection(db, "poems", poem.id, "comments"));
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => {
            const ta = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
            const tb = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
            return tb - ta;
          });
          setComments(list);
        } catch (e) {
          setComments([]);
        }
      } finally {
        setCommentsLoading(false);
      }
    };

    if (poem?.id) fetchComments();
  }, [poem?.id]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setCommentError("Please write a comment.");
      return;
    }
    setSubmitting(true);
    setCommentError("");
    try {
      const payload = {
        name: name.trim() || "Anonymous",
        text: trimmed,
        createdAt: new Date(),
      };
      const ref = await addDoc(collection(db, "poems", poem.id, "comments"), payload);
      setComments((prev) => [{ id: ref.id, ...payload }, ...prev]);
      setText("");
    } catch (err) {
      console.error("Comment post failed:", err);
      const code = err?.code || "";
      if (code === "permission-denied") {
        setCommentError("Could not post comment: permission denied. Firestore rules for comments may not be deployed yet.");
      } else {
        setCommentError(`Could not post comment${code ? ` (${code})` : ""}. Please try again.`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formatCommentDate = (createdAt) => {
    if (!createdAt) return "";
    const d = createdAt.toDate ? createdAt.toDate() : new Date(createdAt);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  };

  const shareTitle = poem.title || "SukoonNama";

  const handleCopy = async () => {
    try {
      const text = [poem.title, poem.poem, "- SukoonNama by Esha Gupta"]
        .filter(Boolean)
        .join("\n\n");
      await navigator.clipboard.writeText(text);
      alert("Poem copied to clipboard!");
    } catch (err) {
      alert("Unable to copy");
    }
  };

  const handleShare = async () => {
    const text = [poem.title, poem.poem, "Read more on SukoonNama"]
      .filter(Boolean)
      .join("\n\n");
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text, url });
      } catch (err) {
        // ignore
      }
    } else {
      const waUrl = `https://wa.me/?text=${encodeURIComponent(text + "\n" + url)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }
  };

  const related = allPoems
    .filter((p) => p.id !== poem.id && p.category === poem.category)
    .slice(0, 3);

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="poem-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
          <FaTimes />
        </button>
        <div className={styles.content}>
          <div className={styles.header}>
            <div className={styles.headerInfo}>
              <span className={styles.category}>{poem.category}</span>
              {poem.title && (
                <h2 id="poem-title" className={styles.title}>
                  {poem.title}
                </h2>
              )}
            </div>
            <button className={styles.likeLarge} onClick={onLike} aria-label="Like poem">
              <FaHeart /> {poem.likes || 0}
            </button>
          </div>
          <pre className={styles.poemText}>{poem.poem}</pre>
          <div className={styles.actions}>
            <button onClick={handleCopy}>
              <FaCopy /> Copy
            </button>
            <button onClick={handleShare}>
              <FaShareAlt /> Share
            </button>
          </div>

          <div className={styles.comments}>
            <h3 className={styles.commentsTitle}>
              <FaComment /> Comments ({comments.length})
            </h3>

            <form className={styles.commentForm} onSubmit={handleAddComment}>
              <input
                type="text"
                className={styles.commentInput}
                placeholder="Your name (optional)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
              />
              <textarea
                className={styles.commentTextarea}
                placeholder="Write a comment..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={3}
                maxLength={500}
                required
              />
              {commentError && <p className={styles.commentError}>{commentError}</p>}
              <button type="submit" className={styles.commentSubmit} disabled={submitting}>
                {submitting ? "Posting..." : "Post Comment"}
              </button>
            </form>

            <div className={styles.commentList}>
              {commentsLoading ? (
                <p className={styles.commentMuted}>Loading comments...</p>
              ) : comments.length === 0 ? (
                <p className={styles.commentMuted}>No comments yet. Be the first to share your thoughts.</p>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className={styles.commentItem}>
                    <div className={styles.commentMeta}>
                      <span className={styles.commentAuthor}>{c.name || "Anonymous"}</span>
                      {formatCommentDate(c.createdAt) && (
                        <span className={styles.commentDate}>{formatCommentDate(c.createdAt)}</span>
                      )}
                    </div>
                    <p className={styles.commentText}>{c.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        {related.length > 0 && (
          <div className={styles.related}>
            <h3>More from {poem.category}</h3>
            <div className={styles.relatedList}>
              {related.map((r) => (
                <button
                  key={r.id}
                  className={styles.relatedCard}
                  onClick={() => onSelect(r)}
                >
                  <div>
                    {r.title && <h4>{r.title}</h4>}
                    <p>{r.poem?.split("\n").slice(0, 2).join(" ")}</p>
                  </div>
                  <FaArrowRight />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PoemModal;
