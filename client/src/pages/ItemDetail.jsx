import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { itemsAPI, claimsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';
import { DetailSkeleton } from '../components/ui/Skeleton';
import StatusBadge from '../components/ui/StatusBadge';
import Avatar from '../components/ui/Avatar';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import QRCodeCard from '../components/ui/QRCodeCard';
import MatchesPanel from '../components/ui/MatchesPanel';
import notify from '../utils/notify';

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [item, setItem]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [claims, setClaims]     = useState([]);
  const [claimForm, setClaimForm] = useState({ message: '', proofDescription: '' });
  const [claimLoading, setClaimLoading] = useState(false);

  // Modals
  const [showClaimModal,   setShowClaimModal]   = useState(false);
  const [showImageModal,   setShowImageModal]   = useState(false);
  const [showDeleteConfirm,setShowDeleteConfirm] = useState(false);
  const [showQRModal,      setShowQRModal]      = useState(false);

  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await itemsAPI.getOne(id);
        setItem(res.data.data);
        if (user && res.data.data.postedBy._id === user._id) {
          setIsOwner(true);
          const cr = await claimsAPI.getForItem(id);
          setClaims(cr.data.data);
        }
      } catch {
        notify.error('Item not found');
        navigate('/items');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, user]);

  const handleClaim = async (e) => {
    e.preventDefault();
    setClaimLoading(true);
    try {
      await claimsAPI.create({ itemId: id, ...claimForm });
      notify.success('Claim submitted! The owner will review it.');
      setShowClaimModal(false);
      setClaimForm({ message: '', proofDescription: '' });
    } catch (err) {
      notify.error(err.response?.data?.message || 'Failed to submit claim');
    } finally { setClaimLoading(false); }
  };

  const handleClaimUpdate = async (claimId, status) => {
    try {
      await claimsAPI.updateStatus(claimId, status);
      setClaims(p => p.map(c => c._id === claimId ? { ...c, status } : c));
      if (status === 'approved') {
        setItem(p => ({ ...p, status: 'claimed' }));
        notify.success('Claim approved! Item marked as claimed.');
      } else {
        notify.info('Claim rejected.');
      }
    } catch (err) { notify.error(err.response?.data?.message || 'Failed'); }
  };

  const handleDelete = async () => {
    try {
      await itemsAPI.delete(id);
      notify.success('Item deleted.');
      navigate('/dashboard');
    } catch (err) { notify.error(err.response?.data?.message || 'Failed to delete'); }
  };

  if (loading) return <DetailSkeleton />;
  if (!item)   return null;

  const imageUrl  = item.image ? `http://localhost:5000${item.image}` : null;
  const canClaim  = user && !isOwner && item.status === 'open';

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} className="page">
      <div className="max-w-5xl mx-auto">

        {/* Back button */}
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-[var(--text-3)] hover:text-[var(--text-1)] mb-8 transition-colors group">
          <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
          </svg>
          Back
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* ── Left ── */}
          <div className="space-y-4">
            {/* Main image */}
            <div
              className={`relative rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--bg-raised)] h-72 ${imageUrl ? 'cursor-zoom-in' : ''}`}
              onClick={() => imageUrl && setShowImageModal(true)}
            >
              {imageUrl ? (
                <>
                  <img src={imageUrl} alt={item.title}
                    className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500" />
                  <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm rounded-lg px-2.5 py-1 text-xs text-white flex items-center gap-1.5 opacity-0 hover:opacity-100 transition-opacity">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                    </svg>
                    Click to expand
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[var(--text-3)]">
                  <span className="text-6xl opacity-15">📦</span>
                  <span className="text-sm">No photo provided</span>
                </div>
              )}
            </div>

            {/* Map */}
            <MapView
              lat={item.location?.lat}
              lng={item.location?.lng}
              locationName={item.location?.name}
              type={item.type}
              height="240px"
            />
          </div>

          {/* ── Right ── */}
          <div className="flex flex-col gap-5">
            {/* Badges row */}
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={item.type} />
              <StatusBadge status={item.status} />
              <span className="badge bg-[var(--bg-raised)] text-[var(--text-2)] border border-[var(--border-md)]">
                {item.category}
              </span>
              {/* QR share button */}
              <button
                onClick={() => setShowQRModal(true)}
                title="Share via QR Code"
                className="ml-auto btn-sm btn-surface text-xs flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
                  <rect x="3" y="14" width="7" height="7" rx="1"/>
                  <path strokeLinecap="round" d="M14 14h2m0 0v2m0-2h3m0 0v3m-3 0h3m-6 0h-1"/>
                </svg>
                Share
              </button>
            </div>

            {/* Title */}
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-1)] leading-tight">
              {item.title}
            </h1>

            {/* Description */}
            <p className="text-[var(--text-2)] leading-relaxed">{item.description}</p>

            {/* Meta cards */}
            <div className="grid grid-cols-2 gap-3">
              <MetaCard icon="📅" label="Date"      value={format(new Date(item.date), 'MMMM d, yyyy')} />
              <MetaCard icon="📍" label="Location"  value={item.location?.name || 'Not specified'} />
              <MetaCard icon="🕒" label="Reported"  value={format(new Date(item.createdAt), 'MMM d, yyyy')} />
              <MetaCard icon="🏷️" label="Category"  value={item.category} />
            </div>

            {/* Posted by */}
            {item.postedBy && (
              <div className="card p-4 flex items-center gap-3">
                <Avatar name={item.postedBy.name} size="lg" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-[var(--text-3)] mb-0.5">Posted by</p>
                  <p className="font-semibold text-[var(--text-1)]">{item.postedBy.name}</p>
                  {item.postedBy.phone && (
                    <a href={`tel:${item.postedBy.phone}`} className="text-sm text-brand-400 hover:text-brand-300 transition-colors">
                      {item.postedBy.phone}
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-3">
              {canClaim && (
                <>
                  <Link
                    to={`/chat/${item.postedBy._id}`}
                    state={{ itemTitle: item.title, itemId: item._id }}
                    className="btn-lg btn-surface w-full justify-center"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
                    </svg>
                    Message Owner
                  </Link>
                  <button onClick={() => setShowClaimModal(true)} className="btn-lg btn-brand w-full">
                    📋 Submit a Claim
                  </button>
                </>
              )}

              {isOwner && (
                <div className="flex gap-3">
                  <Link to={`/report/${item._id}`} className="btn-lg btn-surface flex-1 justify-center">
                    ✏️ Edit Item
                  </Link>
                  <button onClick={() => setShowDeleteConfirm(true)} className="btn-lg btn-danger flex-1">
                    🗑️ Delete
                  </button>
                </div>
              )}

              {!user && (
                <Link to="/login" className="btn-lg btn-brand w-full justify-center">
                  Sign in to Claim This Item
                </Link>
              )}

              {item.status !== 'open' && user && !isOwner && (
                <div className="p-3 bg-[var(--bg-raised)] border border-[var(--border)] rounded-xl text-sm text-[var(--text-3)] text-center">
                  This item is no longer available — it has been {item.status}.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Smart Matches ── */}
        <div className="mt-8">
          <MatchesPanel itemId={item._id} itemType={item.type} />
        </div>

        {/* ── Claims (owner view) ── */}
        {isOwner && claims.length > 0 && (
          <motion.div initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.3 }} className="mt-8">
            <h2 className="font-display text-2xl font-bold text-[var(--text-1)] mb-5">
              Claims <span className="text-[var(--text-3)] font-normal text-lg">({claims.length})</span>
            </h2>
            <div className="space-y-3">
              {claims.map(claim => (
                <div key={claim._id} className="card p-5">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={claim.claimedBy?.name} size="md" />
                      <div>
                        <p className="font-semibold text-[var(--text-1)]">{claim.claimedBy?.name}</p>
                        <p className="text-xs text-[var(--text-3)]">{claim.claimedBy?.email}</p>
                      </div>
                    </div>
                    <StatusBadge status={claim.status} />
                  </div>

                  <p className="text-[var(--text-2)] text-sm leading-relaxed mb-1">{claim.message}</p>
                  {claim.proofDescription && (
                    <p className="text-[var(--text-3)] text-xs italic">Proof: {claim.proofDescription}</p>
                  )}

                  {claim.status === 'pending' && (
                    <div className="flex gap-2 mt-4">
                      <button onClick={() => handleClaimUpdate(claim._id, 'approved')}
                        className="flex-1 py-2 text-sm font-medium rounded-xl bg-success-500/10 border border-success-500/25 text-success-400 hover:bg-success-500/20 transition-colors">
                        ✅ Approve
                      </button>
                      <button onClick={() => handleClaimUpdate(claim._id, 'rejected')}
                        className="flex-1 py-2 text-sm font-medium rounded-xl bg-danger-500/10 border border-danger-500/25 text-danger-400 hover:bg-danger-500/20 transition-colors">
                        ❌ Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* ── Claim Modal ── */}
      <Modal open={showClaimModal} onClose={() => setShowClaimModal(false)} title="Submit a Claim" size="md">
        <form onSubmit={handleClaim} className="space-y-4">
          <div>
            <label className="field-label">Why does this item belong to you? *</label>
            <textarea
              value={claimForm.message}
              onChange={e => setClaimForm({ ...claimForm, message: e.target.value })}
              className="field-input resize-none h-28"
              placeholder="Be specific — mention purchase date, serial number, unique features…"
              required
            />
          </div>
          <div>
            <label className="field-label">Proof / Additional Details</label>
            <textarea
              value={claimForm.proofDescription}
              onChange={e => setClaimForm({ ...claimForm, proofDescription: e.target.value })}
              className="field-input resize-none h-20"
              placeholder="Receipt info, serial number, model number, unique marks…"
            />
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => setShowClaimModal(false)} className="btn-md btn-surface flex-1">Cancel</button>
            <button type="submit" disabled={claimLoading} className="btn-md btn-brand flex-1">
              {claimLoading ? 'Submitting…' : 'Submit Claim'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ── QR Share Modal ── */}
      <Modal open={showQRModal} onClose={() => setShowQRModal(false)} title="Share This Item" size="sm">
        <QRCodeCard itemId={item._id} itemTitle={item.title} />
      </Modal>

      {/* ── Full-screen Image Modal ── */}
      <AnimatePresence>
        {showImageModal && imageUrl && (
          <motion.div
            initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
            onClick={() => setShowImageModal(false)}
          >
            <motion.img
              initial={{ scale:0.9 }} animate={{ scale:1 }} exit={{ scale:0.9 }}
              src={imageUrl} alt={item.title}
              className="max-w-full max-h-full object-contain rounded-2xl shadow-modal"
              onClick={e => e.stopPropagation()}
            />
            <button
              onClick={() => setShowImageModal(false)}
              className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-lg transition-colors"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Delete Confirm ── */}
      <ConfirmDialog
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Item"
        message="This will permanently delete the item and all associated claims. This cannot be undone."
        danger
      />
    </motion.div>
  );
}

function MetaCard({ icon, label, value }) {
  return (
    <div className="card p-3.5">
      <p className="text-2xs text-[var(--text-3)] mb-1 uppercase tracking-wide">{icon} {label}</p>
      <p className="text-sm text-[var(--text-1)] font-medium truncate">{value}</p>
    </div>
  );
}
