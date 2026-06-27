import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { itemsAPI } from '../services/api';
import LocationPicker from '../components/LocationPicker';
import notify from '../utils/notify';

const CATS = ['Electronics','Clothing','Accessories','Documents','Keys','Wallet','Bag','Pet','Other'];

export default function ReportItem() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    title: '', description: '', type: 'lost', category: 'Other',
    date: new Date().toISOString().split('T')[0],
    locationName: '', lat: null, lng: null, status: 'open',
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(isEdit);
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      try {
        const res = await itemsAPI.getOne(id);
        const it = res.data.data;
        setForm({ title: it.title, description: it.description, type: it.type, category: it.category,
          date: it.date.split('T')[0], locationName: it.location?.name || '', lat: it.location?.lat || null,
          lng: it.location?.lng || null, status: it.status });
        if (it.image) setPreview(`http://localhost:5000${it.image}`);
      } catch { notify.error('Failed to load item'); }
      finally { setFetchLoading(false); }
    })();
  }, [id, isEdit]);

  const handleImage = e => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { notify.error('Image must be under 5MB'); return; }
    setImage(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => { if (v !== null && v !== undefined) fd.append(k, v); });
    if (image) fd.append('image', image);
    try {
      if (isEdit) { await itemsAPI.update(id, fd); notify.success('Item updated!'); }
      else { await itemsAPI.create(fd); notify.success('Item reported to the community!'); }
      navigate('/dashboard');
    } catch (err) {
      notify.error(err.response?.data?.message || 'Failed to save item');
    } finally { setLoading(false); }
  };

  if (fetchLoading) return (
    <div className="page flex items-center justify-center py-20">
      <div className="w-8 h-8 border-2 border-[var(--border-md)] border-t-brand-500 rounded-full animate-spin" />
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} className="page-sm">
      <div className="mb-8">
        <p className="text-brand-400 text-xs font-mono uppercase tracking-widest mb-2">
          {isEdit ? 'Update report' : 'New report'}
        </p>
        <h1 className="font-display text-4xl font-bold text-[var(--text-1)]">
          {isEdit ? 'Edit Item' : 'Report an Item'}
        </h1>
        <p className="text-[var(--text-3)] mt-1.5">
          {isEdit ? 'Update your item details below.' : 'Help the community find lost items or claim found ones.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Type */}
        <div>
          <label className="field-label">What happened?</label>
          <div className="grid grid-cols-2 gap-3">
            {[
              { v: 'lost', label: '🔴 I Lost This', desc: 'Report your missing item' },
              { v: 'found', label: '🟢 I Found This', desc: 'Report an item you found' },
            ].map(t => (
              <button key={t.v} type="button" onClick={() => setForm({ ...form, type: t.v })}
                className={`p-4 rounded-2xl border-2 text-left transition-all duration-200 ${
                  form.type === t.v
                    ? t.v === 'lost'
                      ? 'border-danger-500 bg-danger-500/10'
                      : 'border-success-500 bg-success-500/10'
                    : 'border-[var(--border-md)] bg-[var(--bg-raised)] hover:border-[var(--border-md)]'
                }`}>
                <div className="font-semibold text-[var(--text-1)] mb-0.5">{t.label}</div>
                <div className="text-xs text-[var(--text-3)]">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="field-label">Title *</label>
          <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
            className="field-input" placeholder="e.g. Black iPhone 14, Blue Backpack…" required maxLength={100} />
        </div>

        {/* Description */}
        <div>
          <label className="field-label">Description *</label>
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
            className="field-input resize-none h-28" placeholder="Describe colour, size, unique identifiers, brand, model…" required />
        </div>

        {/* Category + Date row */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="field-label">Category</label>
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
              className="field-input">
              {CATS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label">Date {form.type === 'lost' ? 'Lost' : 'Found'} *</label>
            <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })}
              className="field-input" required max={new Date().toISOString().split('T')[0]} />
          </div>
        </div>

        {/* Status (edit only) */}
        {isEdit && (
          <div>
            <label className="field-label">Status</label>
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="field-input">
              <option value="open">Open</option>
              <option value="claimed">Claimed</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        )}

        {/* Location */}
        <div>
          <label className="field-label">Location Name</label>
          <input type="text" value={form.locationName} onChange={e => setForm({ ...form, locationName: e.target.value })}
            className="field-input mb-3" placeholder="e.g. Central Park, MG Road, Surat Railway Station" />
          <label className="field-label">Pin on Map <span className="normal-case text-[var(--text-3)] font-normal">(click to set)</span></label>
          <LocationPicker lat={form.lat} lng={form.lng} onChange={(lat, lng) => setForm(p => ({ ...p, lat, lng }))} />
        </div>

        {/* Image upload */}
        <div>
          <label className="field-label">Photo</label>
          <div className="flex gap-4 items-start">
            <label className="flex-1 flex flex-col items-center justify-center h-32 rounded-2xl border-2 border-dashed border-[var(--border-md)] cursor-pointer hover:border-brand-500/50 hover:bg-brand-500/5 transition-all duration-200 group">
              <svg className="w-6 h-6 text-[var(--text-3)] mb-2 group-hover:text-brand-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-xs text-[var(--text-3)] group-hover:text-brand-400 transition-colors">
                {image ? image.name : 'Upload photo'}
              </span>
              <span className="text-2xs text-[var(--text-3)] mt-0.5">JPG, PNG, GIF — max 5MB</span>
              <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
            </label>
            {preview && (
              <div className="relative w-32 h-32 rounded-2xl overflow-hidden border border-[var(--border-md)] flex-shrink-0">
                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                <button type="button" onClick={() => { setImage(null); setPreview(''); }}
                  className="absolute top-2 right-2 w-6 h-6 bg-black/70 rounded-full text-white hover:bg-black flex items-center justify-center text-xs transition-colors">
                  ✕
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate(-1)} className="btn-lg btn-surface flex-1">Cancel</button>
          <button type="submit" disabled={loading} className="btn-lg btn-brand flex-1">
            {loading ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />{isEdit ? 'Updating…' : 'Reporting…'}</>
            ) : isEdit ? '✅ Update Item' : '📋 Submit Report'}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
