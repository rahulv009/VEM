import { useEffect, useState } from 'react';
import {
  BOOTH_STYLES,
  buildFairFromTemplate,
  DEFAULT_EVENT,
  HALL_LAYOUTS,
  HALL_THEMES,
  SPORT_TYPES,
} from '../data/fallbackHalls';
import { useAuth } from '../context/AuthContext';
import { resolveBrand } from '../theme/brand';
import { BrandingEditor } from './BrandingEditor';
import { StaffPhotoPicker } from './StaffPhotoPicker';
import {
  applyFairTemplateApi,
  bookStallApi,
  createHallApi,
  deleteHallApi,
  fetchInquiriesApi,
  updateEventConfig,
  updateStallDetails,
} from '../services/api';

const TRACK_PRESETS = [
  { label: 'Royal Blue', color: '#1e3a5f' },
  { label: 'Emerald Turf', color: '#14532d' },
  { label: 'Crimson Track', color: '#7f1d1d' },
  { label: 'Slate Pro', color: '#334155' },
];

const STALL_COUNT_OPTIONS = [4, 6, 8, 10, 12];

export function RoleDashboardModal({
  isOpen,
  user,
  eventConfig,
  halls,
  activeHallId,
  onEventChange,
  onSelectHall,
  onHallsChange,
  onPreviewStallIn3D,
  onClose,
}) {
  const { linkStallToUser } = useAuth();
  const isHost = user?.role === 'host' || user?.role === 'admin';
  const isExhibitor = user?.role === 'exhibitor';

  const allStalls = (halls || []).flatMap((h) => h.stalls || []);
  const myBookedStall = allStalls.find(
    (s) =>
      s.id === user?.assignedStallId ||
      (user?.email && s.exhibitorEmail?.toLowerCase() === user.email.toLowerCase())
  );

  const [tab, setTab] = useState('event');
  const [inquiries, setInquiries] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [saving, setSaving] = useState(false);

  // Host: Event config
  const [evName, setEvName] = useState('');
  const [evDates, setEvDates] = useState('');
  const [evEntryType, setEvEntryType] = useState('Free Entry');
  const [evTagline, setEvTagline] = useState('');
  const [evOrganizer, setEvOrganizer] = useState('');
  const [brandDraft, setBrandDraft] = useState(() => resolveBrand(eventConfig));

  // Host: Create Hall + Stall Count + Pricing + Theme & Layout
  const [hallName, setHallName] = useState('');
  const [hallStallCount, setHallStallCount] = useState(6);
  const [hallStandardPrice, setHallStandardPrice] = useState(5000);
  const [hallPremiumPrice, setHallPremiumPrice] = useState(10000);
  const [hallTheme, setHallTheme] = useState('convention');
  const [layoutType, setLayoutType] = useState('u-shape');
  const [trackColor, setTrackColor] = useState('#1e3a5f');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null); // hall waiting for "Yes, delete"

  // Exhibitor: Book & Pay
  const [bookingHallId, setBookingHallId] = useState('');
  const [bookingStall, setBookingStall] = useState(null);
  const [bookBrandName, setBookBrandName] = useState('');
  const [bookCategory, setBookCategory] = useState('');
  const [bookBoothStyle, setBookBoothStyle] = useState('canopy');
  const [bookSport, setBookSport] = useState('running');
  const [bookAccent, setBookAccent] = useState('#2563eb');
  const [bookPaymentMethod, setBookPaymentMethod] = useState('UPI');

  // Host / Exhibitor: Edit Stall
  const editableStalls = isHost ? allStalls : myBookedStall ? [myBookedStall] : [];
  const [editStallId, setEditStallId] = useState('');
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editBoothStyle, setEditBoothStyle] = useState('canopy');
  const [editPrice, setEditPrice] = useState(5000);
  const [editEmail, setEditEmail] = useState('');
  const [editAccent, setEditAccent] = useState('#ea580c');
  const [editSecondary, setEditSecondary] = useState('#18222f');
  const [editSport, setEditSport] = useState('running');
  const [editOverview, setEditOverview] = useState('');
  const [editOfferings, setEditOfferings] = useState('');
  const [editRepNote, setEditRepNote] = useState('');
  const [editBrochureUrl, setEditBrochureUrl] = useState('');
  const [editStaffPhoto, setEditStaffPhoto] = useState('');
  const [editStaffFraming, setEditStaffFraming] = useState('waist');

  useEffect(() => {
    if (!isOpen) return;
    setTab(isHost ? 'event' : myBookedStall ? 'customize' : 'book');
    setStatusMsg('');
    setBookingStall(null);
    setBookingHallId(activeHallId || halls[0]?.id || '');
    fetchInquiriesApi(isHost ? null : myBookedStall?.id).then(setInquiries);
  }, [isOpen, isHost, activeHallId, myBookedStall?.id]);

  // Kept separate so saving the fair settings refreshes the form without wiping the "Saved" message
  useEffect(() => {
    if (!isOpen) return;
    setEvName(eventConfig?.name || '');
    setEvDates(eventConfig?.dates || 'Dec 15 – Dec 18, 2026');
    setEvEntryType(eventConfig?.entryType || 'Free Entry');
    setEvTagline(eventConfig?.tagline || '');
    setEvOrganizer(eventConfig?.organizer || '');
    setBrandDraft(resolveBrand(eventConfig));
  }, [isOpen, eventConfig]);

  useEffect(() => {
    const target = editableStalls.find((s) => s.id === editStallId) || editableStalls[0];
    if (target) {
      setEditStallId(target.id);
      setEditName(target.name || '');
      setEditCategory(target.category || '');
      setEditBoothStyle(target.boothStyle || 'canopy');
      setEditPrice(target.price || 5000);
      setEditEmail(target.exhibitorEmail || '');
      setEditAccent(target.accentHex || '#ea580c');
      setEditSecondary(target.secondaryHex || '#18222f');
      setEditSport(target.sportType || 'running');
      setEditOverview(target.overview || '');
      setEditOfferings((target.offerings || []).join('\n'));
      setEditRepNote(target.repNote || '');
      setEditBrochureUrl(target.brochureUrl || '');
      setEditStaffPhoto(target.staffPhoto || '');
      setEditStaffFraming(target.staffPhotoFraming || 'waist');
    }
  }, [isOpen, editStallId, halls]);

  if (!isOpen || !user || (!isHost && !isExhibitor)) return null;

  const totalBooked = allStalls.filter((s) => s.status === 'booked').length;
  const totalRevenue = allStalls
    .filter((s) => s.status === 'booked')
    .reduce((sum, s) => sum + Number(s.price || 0), 0);

  async function handleSaveEvent(e) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    try {
      const updated = await updateEventConfig({
        name: evName.trim() || DEFAULT_EVENT.name,
        dates: evDates.trim(),
        entryType: evEntryType,
        tagline: evTagline.trim(),
        organizer: evOrganizer.trim() || DEFAULT_EVENT.organizer,
        primaryColor: brandDraft.primaryColor,
        accentColor: brandDraft.accentColor,
        logoUrl: brandDraft.logoUrl.trim(),
        bannerUrl: brandDraft.bannerUrl.trim(),
      });
      onEventChange(updated);
      setStatusMsg('Fair settings and branding saved!');
    } catch (err) {
      setStatusMsg(err.message || 'Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleApplyTemplate(templateId) {
    const built = buildFairFromTemplate(templateId);
    // A template changes halls and text, but keeps the host's logo, colours and banner
    built.event = { ...built.event, ...resolveBrand(eventConfig) };
    await applyFairTemplateApi(built.event, built.halls);
    onEventChange(built.event);
    onHallsChange(built.halls);
    if (built.halls[0]) onSelectHall(built.halls[0].id);
    setStatusMsg(`Loaded "${built.event.name}"! Open 3D to see the custom layout.`);
  }

  async function handleCreateHall(e) {
    e.preventDefault();
    if (!hallName.trim()) return;
    setSaving(true);
    setStatusMsg('');
    try {
      const created = await createHallApi({
        name: hallName,
        stallCount: hallStallCount,
        standardPrice: hallStandardPrice,
        premiumPrice: hallPremiumPrice,
        hallTheme,
        layoutType,
        trackColor,
      });
      onHallsChange([...halls, created]);
      onSelectHall(created.id);
      setHallName('');
      setStatusMsg(
        `Hall "${created.name}" created with ${created.stalls.length} priced stalls!`
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteHall(hallId) {
    setConfirmDeleteId(null);
    // An event always keeps at least one hall, so visitors have somewhere to go
    if (halls.length <= 1) return;
    const deleted = halls.find((h) => h.id === hallId);
    const nextHalls = await deleteHallApi(hallId);
    onHallsChange(nextHalls);
    if (activeHallId === hallId && nextHalls[0]) {
      onSelectHall(nextHalls[0].id);
    }
    setStatusMsg(`${deleted?.name || 'Hall'} deleted.`);
  }

  async function handleConfirmBooking(e) {
    e.preventDefault();
    if (!bookingStall || !bookBrandName.trim()) return;
    setSaving(true);
    setStatusMsg('');
    try {
      const booked = await bookStallApi({
        stallId: bookingStall.id,
        exhibitorEmail: user.email,
        brandName: bookBrandName,
        category: bookCategory,
        boothStyle: bookBoothStyle,
        sportType: bookSport,
        accentHex: bookAccent,
        paymentMethod: bookPaymentMethod,
      });

      if (booked) {
        const nextHalls = halls.map((h) => ({
          ...h,
          stalls: h.stalls.map((s) => (s.id === booked.id ? booked : s)),
        }));
        onHallsChange(nextHalls);
        linkStallToUser(booked.id);
        setEditStallId(booked.id);
        setBookingStall(null);
        setBookBrandName('');
        setBookCategory('');
        setTab('customize');
        setStatusMsg(
          `Booked ${booked.boothCode} for ₹${Number(booked.price || 0).toLocaleString('en-IN')} (${bookPaymentMethod})!`
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCustomize(e) {
    e.preventDefault();
    if (!editStallId) return;
    setSaving(true);
    setStatusMsg('');
    try {
      const offeringsArr = editOfferings
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean);

      const updates = {
        name: editName.trim() || 'Brand Booth',
        category: editCategory.trim(),
        boothStyle: editBoothStyle,
        accentHex: editAccent,
        secondaryHex: editSecondary,
        sportType: editSport,
        overview: editOverview,
        offerings: offeringsArr.length > 0 ? offeringsArr : ['Featured Showcase'],
        repNote: editRepNote,
        brochureUrl: editBrochureUrl.trim(),
        staffPhoto: editStaffPhoto,
        staffPhotoFraming: editStaffFraming,
      };
      if (isHost) {
        updates.price = Number(editPrice) || 5000;
        updates.exhibitorEmail = editEmail.trim().toLowerCase();
      }

      const updated = await updateStallDetails(editStallId, updates);
      if (updated) {
        const nextHalls = halls.map((h) => ({
          ...h,
          stalls: h.stalls.map((s) => (s.id === updated.id ? updated : s)),
        }));
        onHallsChange(nextHalls);
        setStatusMsg(`"${updated.name}" updated live in 3D!`);
      }
    } catch (err) {
      setStatusMsg(err.message || 'Could not save the stall. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const activeEditStall = editableStalls.find((s) => s.id === editStallId);
  const bookingHall = halls.find((h) => h.id === bookingHallId) || halls[0];

  return (
    <div
      className="fixed-in-shell fixed inset-0 z-40 flex items-stretch sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      {/* Phones: full-screen sheet. Tablets / desktop: centred card. */}
      <div className="bg-white text-slate-900 rounded-none sm:rounded-3xl max-w-2xl w-full h-full sm:h-auto max-h-full sm:max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 pt-[calc(12px+env(safe-area-inset-top,0px))] sm:pt-4 pb-3 sm:pb-4 border-b border-slate-200">
          <div className="min-w-0">
            <span className="block text-xs font-bold uppercase tracking-wider brand-text">
              {isHost ? 'Host Studio' : 'Exhibitor Portal'}
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
              {isHost ? 'Fair Setup, Stalls & Pricing' : 'Book & Customize Your Stall'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 shrink-0 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-lg rounded-xl cursor-pointer"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="shrink-0 flex gap-1.5 px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200 overflow-x-auto brand-strip-scroll">
          {isHost && (
            <>
              <button
                type="button"
                onClick={() => {
                  setTab('event');
                  setStatusMsg('');
                }}
                className={`px-3.5 py-2 rounded-full text-sm font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
                  tab === 'event' ? 'brand-bg border border-transparent' : 'bg-white text-slate-700 border border-slate-300'
                }`}
              >
                1. Fair Setup
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('halls');
                  setStatusMsg('');
                }}
                className={`px-3.5 py-2 rounded-full text-sm font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
                  tab === 'halls' ? 'brand-bg border border-transparent' : 'bg-white text-slate-700 border border-slate-300'
                }`}
              >
                2. Halls &amp; Pricing ({halls.length})
              </button>
            </>
          )}

          {isExhibitor && (
            <button
              type="button"
              onClick={() => {
                setTab('book');
                setStatusMsg('');
              }}
              className={`px-3.5 py-2 rounded-full text-sm font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
                tab === 'book' ? 'brand-bg border border-transparent' : 'bg-white text-slate-700 border border-slate-300'
              }`}
            >
              Book Stall
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setTab('customize');
              setStatusMsg('');
            }}
            className={`px-3.5 py-2 rounded-full text-sm font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
              tab === 'customize' ? 'brand-bg border border-transparent' : 'bg-white text-slate-700 border border-slate-300'
            }`}
          >
            {isHost ? `3. Stalls (${allStalls.length})` : 'My Booth 3D'}
          </button>

          <button
            type="button"
            onClick={() => {
              setTab('inquiries');
              setStatusMsg('');
            }}
            className={`px-3.5 py-2 rounded-full text-sm font-semibold cursor-pointer shrink-0 whitespace-nowrap ${
              tab === 'inquiries' ? 'brand-bg border border-transparent' : 'bg-white text-slate-700 border border-slate-300'
            }`}
          >
            Inquiries ({inquiries.length})
          </button>
        </div>

        <div className="flex-1 min-h-0 p-4 sm:p-5 pb-[calc(16px+env(safe-area-inset-bottom,0px))] overflow-y-auto overscroll-contain calm-scroll space-y-4">
          {statusMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold px-3.5 py-2.5">
              {statusMsg}
            </div>
          )}

          {/* HOST TAB 1: FAIR SETUP */}
          {tab === 'event' && isHost && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center min-w-0">
                  <div className="text-xs text-slate-500 font-semibold">Halls</div>
                  <div className="text-lg sm:text-xl font-bold text-slate-900">{halls.length}</div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center min-w-0">
                  <div className="text-xs text-slate-500 font-semibold">Booked Stalls</div>
                  <div className="text-lg sm:text-xl font-bold text-emerald-700">
                    {totalBooked}/{allStalls.length}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center min-w-0">
                  <div className="text-xs text-slate-500 font-semibold">Stall Revenue</div>
                  <div className="text-lg sm:text-xl font-bold brand-text break-words">
                    ₹{totalRevenue.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 p-3.5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Quick-start templates
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'blank', label: 'Blank Custom' },
                    { id: 'tech', label: 'Tech Expo' },
                    { id: 'realestate', label: 'Property Fair' },
                    { id: 'sports', label: 'Sports Expo' },
                  ].map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleApplyTemplate(tpl.id)}
                      className="min-h-[44px] px-2.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold leading-tight cursor-pointer transition-colors"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSaveEvent} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Fair / Event Name</label>
                  <input
                    type="text"
                    required
                    value={evName}
                    onChange={(e) => setEvName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Event Dates</label>
                    <input
                      type="text"
                      value={evDates}
                      onChange={(e) => setEvDates(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Visitor Entry</label>
                    <select
                      value={evEntryType}
                      onChange={(e) => setEvEntryType(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                    >
                      <option value="Free Entry">Free Entry</option>
                      <option value="Ticketed Pass">Ticketed Pass</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Organizer Name</label>
                  <input
                    type="text"
                    value={evOrganizer}
                    onChange={(e) => setEvOrganizer(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Lobby Welcome Tagline</label>
                  <textarea
                    rows={2}
                    value={evTagline}
                    onChange={(e) => setEvTagline(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>

                <BrandingEditor
                  eventName={evName}
                  tagline={evTagline}
                  value={brandDraft}
                  onChange={(patch) => setBrandDraft((prev) => ({ ...prev, ...patch }))}
                  onError={setStatusMsg}
                />

                <button
                  type="submit"
                  disabled={saving}
                  className="sticky bottom-0 w-full walk-btn brand-bg font-semibold py-3 rounded-xl shadow-lg cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Fair Settings'}
                </button>
              </form>
            </div>
          )}

          {/* HOST TAB 2: HALLS, STALL COUNT & PRICING */}
          {tab === 'halls' && isHost && (
            <div className="space-y-5">
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Your Event Halls</h3>
                {halls.map((h) => {
                  const booked = h.stalls.filter((s) => s.status === 'booked').length;
                  const confirming = confirmDeleteId === h.id;
                  const onlyHall = halls.length <= 1;
                  return (
                    <div key={h.id} className="p-3 rounded-xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{h.name}</div>
                        <div className="text-xs text-slate-500">
                          {booked}/{h.stalls.length} booked • Std ₹{Number(h.standardPrice || 5000).toLocaleString('en-IN')} / Prem ₹{Number(h.premiumPrice || 10000).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectHall(h.id);
                            onClose();
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                            h.id === activeHallId
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          {h.id === activeHallId ? 'Active' : 'Open 3D'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(confirming ? null : h.id)}
                          aria-expanded={confirming}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    {confirming && (
                      <div role="alert" className="mt-3 rounded-xl bg-rose-50 border border-rose-200 p-3 text-sm">
                        {onlyHall ? (
                          <>
                            <p className="text-rose-800">
                              This is the only hall in your event, and visitors need at least one hall. Create
                              another hall first, then you can delete this one.
                            </p>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="mt-2 px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-300 text-slate-700 cursor-pointer"
                            >
                              OK
                            </button>
                          </>
                        ) : (
                          <>
                            <p className="text-rose-800">
                              Delete <strong>{h.name}</strong>?
                              {booked > 0
                                ? ` Its ${booked} booked stall${booked === 1 ? '' : 's'} will be removed too.`
                                : ''}{' '}
                              This cannot be undone.
                            </p>
                            <div className="mt-2 flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleDeleteHall(h.id)}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                              >
                                Yes, delete hall
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-300 text-slate-700 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleCreateHall} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <h3 className="font-bold text-slate-900">Create New Hall &amp; Set Stall Pricing</h3>
                <input
                  type="text"
                  required
                  value={hallName}
                  onChange={(e) => setHallName(e.target.value)}
                  placeholder="Hall Name (e.g. Tech & Wellness Plaza)"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      3D Environment Theme
                    </label>
                    <select
                      value={hallTheme}
                      onChange={(e) => setHallTheme(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm bg-white"
                    >
                      {HALL_THEMES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      3D Floor Layout
                    </label>
                    <select
                      value={layoutType}
                      onChange={(e) => setLayoutType(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm bg-white"
                    >
                      {HALL_LAYOUTS.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Total Stalls</label>
                    <select
                      value={hallStallCount}
                      onChange={(e) => setHallStallCount(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm bg-white"
                    >
                      {STALL_COUNT_OPTIONS.map((n) => (
                        <option key={n} value={n}>
                          {n} Stalls
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Standard (₹)</label>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={hallStandardPrice}
                      onChange={(e) => setHallStandardPrice(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Premium (₹)</label>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={hallPremiumPrice}
                      onChange={(e) => setHallPremiumPrice(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">Dome Track Color</label>
                  <div className="flex flex-wrap gap-2">
                    {TRACK_PRESETS.map((p) => (
                      <button
                        key={p.color}
                        type="button"
                        onClick={() => setTrackColor(p.color)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                          trackColor === p.color ? 'border-slate-900 ring-2 ring-blue-500 bg-white' : 'border-slate-300 bg-white'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: p.color }} />
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full walk-btn bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl cursor-pointer"
                >
                  {saving ? 'Creating...' : `+ Create Hall with ${hallStallCount} Stalls`}
                </button>
              </form>
            </div>
          )}

          {/* EXHIBITOR TAB: BOOK & PAY FOR STALL */}
          {tab === 'book' && isExhibitor && (
            <div className="space-y-4">
              {!bookingStall ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold uppercase text-slate-500">Select Exhibition Hall</label>
                    <select
                      value={bookingHall?.id || ''}
                      onChange={(e) => setBookingHallId(e.target.value)}
                      className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    >
                      {halls.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(bookingHall?.stalls || []).map((s) => {
                      const isAvailable = s.status === 'available';
                      const isMine = s.id === myBookedStall?.id;
                      return (
                        <div
                          key={s.id}
                          className={`p-3.5 rounded-2xl border flex flex-col justify-between gap-2 ${
                            isMine
                              ? 'bg-blue-50 border-blue-400'
                              : isAvailable
                              ? 'bg-white border-slate-200'
                              : 'bg-slate-100 border-slate-200 opacity-75'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold uppercase text-slate-500">
                                {s.boothCode.split('•')[0].trim()}
                              </span>
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                  s.tier === 'premium'
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {s.tier || 'standard'}
                              </span>
                            </div>
                            <div className="font-bold text-slate-900 mt-1">
                              {isAvailable ? 'Available Slot' : s.name}
                            </div>
                            <div className="text-sm font-bold text-emerald-700 mt-0.5">
                              ₹{Number(s.price || 5000).toLocaleString('en-IN')}
                            </div>
                          </div>

                          {isMine ? (
                            <span className="text-xs font-bold text-blue-700">✓ Your Booked Stall</span>
                          ) : isAvailable ? (
                            <button
                              type="button"
                              onClick={() => setBookingStall(s)}
                              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                            >
                              Book &amp; Pay ₹{Number(s.price || 5000).toLocaleString('en-IN')}
                            </button>
                          ) : (
                            <span className="text-xs font-semibold text-slate-500">Already Booked</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <form onSubmit={handleConfirmBooking} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold uppercase text-emerald-700">Stall Booking &amp; Payment</div>
                      <h3 className="font-bold text-slate-900">
                        {bookingStall.boothCode} • ₹{Number(bookingStall.price || 5000).toLocaleString('en-IN')}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBookingStall(null)}
                      className="text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      ← Back
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    value={bookBrandName}
                    onChange={(e) => setBookBrandName(e.target.value)}
                    placeholder="Your Brand / Shop Name"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  />
                  <input
                    type="text"
                    value={bookCategory}
                    onChange={(e) => setBookCategory(e.target.value)}
                    placeholder="Category (e.g. Sports Footwear)"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">3D Booth Style</label>
                      <select
                        value={bookBoothStyle}
                        onChange={(e) => setBookBoothStyle(e.target.value)}
                        className="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white"
                      >
                        {BOOTH_STYLES.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Color</label>
                      <input
                        type="color"
                        value={bookAccent}
                        onChange={(e) => setBookAccent(e.target.value)}
                        className="w-full h-10 rounded-xl border border-slate-300 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">3D Model</label>
                      <select
                        value={bookSport}
                        onChange={(e) => setBookSport(e.target.value)}
                        className="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white"
                      >
                        {SPORT_TYPES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Pay Via</label>
                      <select
                        value={bookPaymentMethod}
                        onChange={(e) => setBookPaymentMethod(e.target.value)}
                        className="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white"
                      >
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                        <option value="NetBanking">NetBanking</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full walk-btn bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-2xl cursor-pointer"
                  >
                    {saving
                      ? 'Processing Payment...'
                      : `Pay ₹${Number(bookingStall.price || 5000).toLocaleString('en-IN')} & Confirm Stall`}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TAB: CUSTOMIZE / MANAGE STALL 3D & CONTENT */}
          {tab === 'customize' && (
            <>
              {editableStalls.length === 0 ? (
                <div className="text-center py-8 space-y-3">
                  <p className="text-slate-600 text-sm">You haven&apos;t booked a stall yet.</p>
                  <button
                    type="button"
                    onClick={() => setTab('book')}
                    className="walk-btn bg-emerald-600 text-white font-bold px-5 py-2.5 rounded-2xl cursor-pointer"
                  >
                    Browse Available Stalls
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveCustomize} className="space-y-3">
                  {isHost && editableStalls.length > 0 && (
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                        Select Stall ({activeEditStall?.status === 'booked' ? 'Booked' : 'Available'})
                      </label>
                      <select
                        value={editStallId}
                        onChange={(e) => setEditStallId(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                      >
                        {editableStalls.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} • {s.status === 'booked' ? 'Booked' : 'Available'} • ₹{Number(s.price || 5000).toLocaleString('en-IN')}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Brand Name</label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Category</label>
                      <input
                        type="text"
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>

                  {isHost && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Stall Price (₹)</label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={editPrice}
                          onChange={(e) => setEditPrice(Number(e.target.value))}
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                          Exhibitor Email
                        </label>
                        <input
                          type="email"
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          placeholder="exhibitor@brand.com"
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">3D Booth Style</label>
                      <select
                        value={editBoothStyle}
                        onChange={(e) => setEditBoothStyle(e.target.value)}
                        className="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white"
                      >
                        {BOOTH_STYLES.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Accent Color</label>
                      <input
                        type="color"
                        value={editAccent}
                        onChange={(e) => setEditAccent(e.target.value)}
                        className="w-full h-10 rounded-xl border border-slate-300 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Wall Color</label>
                      <input
                        type="color"
                        value={editSecondary}
                        onChange={(e) => setEditSecondary(e.target.value)}
                        className="w-full h-10 rounded-xl border border-slate-300 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">3D Model</label>
                      <select
                        value={editSport}
                        onChange={(e) => setEditSport(e.target.value)}
                        className="w-full h-10 rounded-xl border border-slate-300 px-2 text-xs bg-white"
                      >
                        {SPORT_TYPES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Overview</label>
                    <textarea
                      rows={2}
                      value={editOverview}
                      onChange={(e) => setEditOverview(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                      Products / Highlights (one per line)
                    </label>
                    <textarea
                      rows={2}
                      value={editOfferings}
                      onChange={(e) => setEditOfferings(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Welcome Note</label>
                      <input
                        type="text"
                        value={editRepNote}
                        onChange={(e) => setEditRepNote(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Brochure URL</label>
                      <input
                        type="url"
                        value={editBrochureUrl}
                        onChange={(e) => setEditBrochureUrl(e.target.value)}
                        placeholder="https://example.com/brochure.pdf"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <StaffPhotoPicker
                    value={editStaffPhoto}
                    framing={editStaffFraming}
                    onChange={setEditStaffPhoto}
                    onFramingChange={setEditStaffFraming}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={saving}
                      className="walk-btn bg-blue-700 hover:bg-blue-800 text-white font-bold py-3 rounded-2xl cursor-pointer"
                    >
                      {saving ? 'Saving...' : 'Save & Update 3D'}
                    </button>
                    {activeEditStall && (
                      <button
                        type="button"
                        onClick={() => {
                          onPreviewStallIn3D(activeEditStall);
                          onClose();
                        }}
                        className="walk-btn bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold py-3 rounded-2xl cursor-pointer"
                      >
                        Preview Booth in 3D ▶
                      </button>
                    )}
                  </div>
                </form>
              )}
            </>
          )}

          {/* TAB: VISITOR INQUIRIES */}
          {tab === 'inquiries' && (
            <div className="space-y-2.5">
              {inquiries.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">
                  No visitor inquiries yet. Visitors can send questions from any stall card.
                </div>
              ) : (
                inquiries.map((inq) => (
                  <div key={inq.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-1">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-bold text-blue-700">{inq.stallName}</span>
                      <span>{new Date(inq.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900">{inq.visitorName}</div>
                    <div className="text-sm text-slate-700">{inq.message}</div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
