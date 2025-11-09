// components/ratings/RatingModal.tsx
"use client";

import { useState } from "react";
import { createRatingAction } from "./actions";
import toast from "react-hot-toast";

type Props = {
  orderId: string;
  fromUserAddress: string;
  targetAddress: string;
  role: "BUYER" | "MERCHANT";
  onClose: () => void;
  onSuccess: () => void;
};

export default function RatingModal({
  orderId,
  fromUserAddress,
  targetAddress,
  role,
  onClose,
  onSuccess,
}: Props) {
  const [communicationScore, setCommunicationScore] = useState(0);
  const [speedScore, setSpeedScore] = useState(0);
  const [trustScore, setTrustScore] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (communicationScore === 0 || speedScore === 0 || trustScore === 0) {
      toast.error("Please rate all categories");
      return;
    }

    setSubmitting(true);

    const result = await createRatingAction({
      orderId,
      fromUserAddress,
      toUserAddress: targetAddress,
      communicationScore,
      speedScore,
      trustScore,
      comment: comment.trim() || undefined,
      role,
    });

    if (result.ok) {
      toast.success("Rating submitted successfully!");
      onSuccess();
      onClose();
    } else {
      toast.error(result.error || "Failed to submit rating");
    }

    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-[#0a1117] border border-white/10 rounded-2xl p-6 max-w-lg w-full mx-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">Rate this {role === 'BUYER' ? 'Buyer' : 'Merchant'}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-6">
          {/* Communication Score */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Communication
            </label>
            <StarRating value={communicationScore} onChange={setCommunicationScore} />
          </div>

          {/* Speed Score */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Speed & Responsiveness
            </label>
            <StarRating value={speedScore} onChange={setSpeedScore} />
          </div>

          {/* Trust Score */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Trust & Reliability
            </label>
            <StarRating value={trustScore} onChange={setTrustScore} />
          </div>

          {/* Comment */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Comment (optional)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience..."
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-white/20 resize-none"
              rows={3}
              maxLength={500}
            />
            <p className="text-xs text-gray-500 mt-1">{comment.length}/500</p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-white/10 text-white rounded-xl font-semibold hover:bg-white/20 transition-all"
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting || communicationScore === 0 || speedScore === 0 || trustScore === 0}
              className="flex-1 px-6 py-3 bg-purple-500 text-white rounded-xl font-semibold hover:bg-purple-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "Submitting..." : "Submit Rating"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StarRating({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [hover, setHover] = useState(0);

  return (
    <div className="flex gap-2">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          className="transition-transform hover:scale-110"
        >
          <svg
            className={`w-8 h-8 ${
              star <= (hover || value) ? "text-yellow-400 fill-current" : "text-gray-600"
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
            />
          </svg>
        </button>
      ))}
    </div>
  );
}
