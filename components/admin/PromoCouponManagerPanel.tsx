"use client";

import {
  AlertCircle,
  CalendarClock,
  Check,
  Power,
  TicketPercent,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import {
  deletePromoCouponAction,
  getPromoCouponsAction,
  removePromoCouponUsageAction,
  savePromoCouponAction,
  togglePromoCouponActiveAction,
  updatePromoCouponImageAction,
  type ActionResult,
} from "@/app/gerbang-elve/panel/actions";
import { ImageUploadField } from "./ImageUploadField";
import {
  PROMO_PACKAGE_TIERS,
  formatCouponBenefit,
  formatCouponExpiry,
  formatCouponScope,
  isCouponBlockingNewPromo,
  isCouponCurrentlyRunning,
  isCouponExpired,
} from "@/lib/promo-coupon";
import {
  PRODUCT_STYLES,
  type ProductStyleItem,
  type PromoCoupon,
  type PromoDiscountType,
  type PromoTargetType,
} from "@/lib/types";
import { Badge, Button, ConfirmDialog } from "./ui";

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-hairline bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-5 border-b border-hairline pb-4">
        <h3 className="font-serif text-lg font-medium text-midnight">{title}</h3>
        {description ? (
          <p className="mt-1 text-xs text-ink-muted">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

interface PromoCouponManagerPanelProps {
  coupons: PromoCoupon[];
  catalogStyles?: ProductStyleItem[];
  referenceTime?: string;
  onResult: (result: ActionResult) => void;
}

function getDefaultExpiryLocal(): string {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:59`;
}

export function PromoCouponManagerPanel({
  coupons,
  catalogStyles,
  referenceTime,
  onResult,
}: PromoCouponManagerPanelProps) {
  const router = useRouter();
  const [localCoupons, setLocalCoupons] = useState<PromoCoupon[]>(coupons);

  useEffect(() => {
    if (coupons.length > 0) {
      setLocalCoupons(coupons);
    }
  }, [coupons]);

  const availableStyles = useMemo(
    () =>
      catalogStyles && catalogStyles.length > 0
        ? catalogStyles
        : PRODUCT_STYLES,
    [catalogStyles]
  );

  const blockingPromo = useMemo(
    () =>
      localCoupons.find((c) => isCouponBlockingNewPromo(c, referenceTime)) ??
      null,
    [localCoupons, referenceTime]
  );

  const [code, setCode] = useState("");
  const [title, setTitle] = useState("Promo Natal & Tahun Baru");
  const [discountType, setDiscountType] = useState<PromoDiscountType>("fixed");
  const [discountValue, setDiscountValue] = useState<string>("25000");
  const [targetType, setTargetType] = useState<PromoTargetType>("all");
  const [selectedTargets, setSelectedTargets] = useState<string[]>([]);
  const [startsAt, setStartsAt] = useState<string>("");
  const [expiresAt, setExpiresAt] = useState<string>(getDefaultExpiryLocal);
  const [popupImageUrl, setPopupImageUrl] = useState<string>("");
  const [pendingDelete, setPendingDelete] = useState<PromoCoupon | null>(null);
  const [replacePrompt, setReplacePrompt] = useState<{
    activeCode: string;
  } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    void getPromoCouponsAction()
      .then((fresh) => {
        if (active && Array.isArray(fresh)) {
          setLocalCoupons(fresh);
          setLoadError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Gagal memuat daftar kupon promo terbaru."
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleTargetValue = (val: string) => {
    setSelectedTargets((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
  };

  const handleTargetTypeChange = (next: PromoTargetType) => {
    setTargetType(next);
    setSelectedTargets([]);
  };

  const submitPromo = (replaceActive: boolean) => {
    startTransition(async () => {
      const res = await savePromoCouponAction(
        {
          code,
          title,
          discount_type: discountType,
          discount_value: Number(discountValue),
          target_type: targetType,
          target_values: targetType === "all" ? [] : selectedTargets,
          starts_at: startsAt ? new Date(startsAt).toISOString() : null,
          expires_at: expiresAt ? new Date(expiresAt).toISOString() : "",
          is_active: true,
          popup_image_url: popupImageUrl.trim() || null,
        },
        { replaceActive }
      );
      if (res.coupons) {
        setLocalCoupons(res.coupons);
      }
      if (res.requiresReplace && res.activeCode) {
        setReplacePrompt({ activeCode: res.activeCode });
        return;
      }
      onResult(res);
      setReplacePrompt(null);
      if (res.ok) {
        setCode("");
        setDiscountValue(discountType === "percent" ? "10" : "25000");
        setTargetType("all");
        setSelectedTargets([]);
        setStartsAt("");
        setExpiresAt(getDefaultExpiryLocal());
        setPopupImageUrl("");
        router.refresh();
      }
    });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (blockingPromo) {
      setReplacePrompt({ activeCode: blockingPromo.code });
      return;
    }
    submitPromo(false);
  };

  const handleUpdateBannerImage = (couponId: string, nextUrl: string) => {
    startTransition(async () => {
      const res = await updatePromoCouponImageAction(
        couponId,
        nextUrl.trim() || null
      );
      if (res.coupons) {
        setLocalCoupons(res.coupons);
      }
      onResult(res);
      if (res.ok) {
        router.refresh();
      }
    });
  };

  const handleToggle = (coupon: PromoCoupon, nextActive: boolean) => {
    startTransition(async () => {
      const res = await togglePromoCouponActiveAction(coupon.id, nextActive);
      if (res.coupons) {
        setLocalCoupons(res.coupons);
      }
      onResult(res);
      if (res.ok) {
        router.refresh();
      }
    });
  };

  const handleDelete = () => {
    if (!pendingDelete) return;
    const id = pendingDelete.id;
    startTransition(async () => {
      const res = await deletePromoCouponAction(id);
      if (res.coupons) {
        setLocalCoupons(res.coupons);
      }
      onResult(res);
      setPendingDelete(null);
      if (res.ok) {
        router.refresh();
      }
    });
  };

  const handleRemoveUsage = (couponId: string, phone: string) => {
    startTransition(async () => {
      const res = await removePromoCouponUsageAction(couponId, phone);
      if (res.coupons) {
        setLocalCoupons(res.coupons);
      }
      onResult(res);
    });
  };

  return (
    <div className="space-y-6">
      {/* Running Promo Banner (1 Active Rule) */}
      {blockingPromo ? (
        <div className="rounded-xl border border-accent/40 bg-midnight p-5 text-ice shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                  <TicketPercent className="h-3 w-3" />
                  {isCouponCurrentlyRunning(blockingPromo, referenceTime)
                    ? "Promo Sedang Berjalan"
                    : "Promo Terjadwal (Aktif)"}
                </span>
                <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-xs font-semibold tracking-widest text-white">
                  {blockingPromo.code}
                </span>
              </div>
              <h3 className="font-serif text-xl font-medium text-white">
                {blockingPromo.title} — {formatCouponBenefit(blockingPromo)}
              </h3>
              <p className="text-xs text-ice/80">
                {formatCouponScope(blockingPromo, availableStyles)} · Berlaku
                s.d.{" "}
                <span className="font-medium text-white">
                  {formatCouponExpiry(blockingPromo.expires_at)} WIB
                </span>
              </p>
              <p className="text-[11px] text-ice/65">
                Popup notifikasi otomatis tampil saat pengunjung pertama kali
                membuka website dan mengarahkan mereka ke Instagram untuk
                melihat kode promo.
              </p>
              <div className="mt-3 max-w-md rounded-lg border border-white/15 bg-white/95 p-3 text-midnight">
                <ImageUploadField
                  label="Gambar Poster Popup"
                  helper="Format potret (4:5 atau 9:16). Langsung tampil saat pengunjung pertama kali membuka website."
                  value={blockingPromo.popup_image_url ?? ""}
                  onChange={(url) =>
                    handleUpdateBannerImage(blockingPromo.id, url)
                  }
                  folder="hero"
                  placeholder="Unggah poster promo..."
                />
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={isPending}
                onClick={() => handleToggle(blockingPromo, false)}
              >
                <Power className="h-3.5 w-3.5" />
                <span>Nonaktifkan</span>
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={isPending}
                onClick={() => setPendingDelete(blockingPromo)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus</span>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3 rounded-xl border border-hairline bg-paper p-4 text-sm text-ink-muted">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <div>
            <p className="font-medium text-midnight">
              Belum ada kupon promo aktif saat ini.
            </p>
            <p className="mt-0.5 text-xs">
              Buat 1 promo di bawah. Sistem membatasi hanya{" "}
              <strong>1 promo berjalan</strong> dalam satu waktu agar promo
              tidak bertumpuk.
            </p>
          </div>
        </div>
      )}

      {/* Create Promo Form */}
      <SectionCard
        title="Buat Kupon Promo Baru"
        description={
          blockingPromo
            ? `Promo "${blockingPromo.code}" sedang aktif. Jika kamu simpan promo baru, sistem akan memberi alert konfirmasi untuk menonaktifkan promo lama otomatis.`
            : "Tentukan kode, jenis potongan, target style/paket, masa berlaku, dan gambar poster popup."
        }
      >
        <form onSubmit={handleCreate} className="space-y-5">
          {blockingPromo ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-accent/30 bg-accent/10 px-4 py-3 text-xs font-medium text-deep">
              <AlertCircle className="h-4 w-4 shrink-0 text-accent" />
              <span>
                Promo <strong>{blockingPromo.code}</strong> sedang berjalan.
                Menyimpan promo baru akan memunculkan konfirmasi untuk{" "}
                <strong>menonaktifkan promo lama otomatis</strong> dan
                menggantinya dengan yang baru.
              </span>
            </div>
          ) : null}

          <fieldset disabled={isPending} className="space-y-5 disabled:opacity-60">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Kode Promo
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.toUpperCase().replace(/\s+/g, ""))
                  }
                  placeholder="Mis. ELVENYE"
                  className="w-full rounded-lg border border-hairline bg-white px-3.5 py-2.5 font-mono text-sm uppercase tracking-wider text-midnight outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Judul Notifikasi Website
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Mis. Promo Natal & Tahun Baru"
                  className="w-full rounded-lg border border-hairline bg-white px-3.5 py-2.5 text-sm text-midnight outline-none focus:border-accent"
                />
              </div>
            </div>

            {/* Discount Type & Value */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Jenis Promo
                </label>
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-hairline bg-paper p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType("fixed");
                      setDiscountValue("25000");
                    }}
                    className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                      discountType === "fixed"
                        ? "bg-deep text-white shadow-xs"
                        : "text-ink-muted hover:text-midnight"
                    }`}
                  >
                    Potongan Harga (Rp)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDiscountType("percent");
                      setDiscountValue("10");
                    }}
                    className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                      discountType === "percent"
                        ? "bg-deep text-white shadow-xs"
                        : "text-ink-muted hover:text-midnight"
                    }`}
                  >
                    Diskon (%)
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  {discountType === "percent"
                    ? "Besar Diskon (%)"
                    : "Nominal Potongan (Rp)"}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={discountType === "percent" ? 99 : undefined}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder={discountType === "percent" ? "10" : "25000"}
                  className="w-full rounded-lg border border-hairline bg-white px-3.5 py-2.5 text-sm tabular-nums text-midnight outline-none focus:border-accent"
                />
              </div>
            </div>

            {/* Target Scope */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Berlaku Untuk
              </label>
              <div className="grid grid-cols-3 gap-2 rounded-lg border border-hairline bg-paper p-1">
                {(
                  [
                    { id: "all", label: "Semua (All)" },
                    { id: "style", label: "Per Style" },
                    { id: "package", label: "Per Paket" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleTargetTypeChange(opt.id)}
                    className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                      targetType === opt.id
                        ? "bg-deep text-white shadow-xs"
                        : "text-ink-muted hover:text-midnight"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {targetType === "style" ? (
                <div className="mt-3 space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {availableStyles.map((st) => {
                      const active = selectedTargets.includes(st.value);
                      return (
                        <button
                          key={st.value}
                          type="button"
                          onClick={() => toggleTargetValue(st.value)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? "border-deep bg-deep text-white"
                              : "border-hairline bg-white text-midnight hover:border-accent"
                          }`}
                        >
                          {active ? <Check className="h-3.5 w-3.5" /> : null}
                          <span>{st.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-ink-muted">
                    Bisa pilih lebih dari 1 style. Jika sebuah desain memakai 2
                    style sekaligus yang keduanya dipilih, potongan tetap hanya
                    dihitung <strong>1 kali</strong> (tidak double).
                  </p>
                </div>
              ) : null}

              {targetType === "package" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {PROMO_PACKAGE_TIERS.map((pkg) => {
                    const active = selectedTargets.includes(pkg);
                    return (
                      <button
                        key={pkg}
                        type="button"
                        onClick={() => toggleTargetValue(pkg)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-deep bg-deep text-white"
                            : "border-hairline bg-white text-midnight hover:border-accent"
                        }`}
                      >
                        {active ? <Check className="h-3.5 w-3.5" /> : null}
                        <span>{pkg}</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* Validity Period */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Mulai Berlaku (Opsional)
                </label>
                <input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-white px-3.5 py-2.5 text-sm text-midnight outline-none focus:border-accent"
                />
                <p className="mt-1 text-[11px] text-ink-muted">
                  Kosongkan jika langsung berlaku sekarang.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Berakhir Pada (Wajib)
                </label>
                <input
                  type="datetime-local"
                  required
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-white px-3.5 py-2.5 text-sm text-midnight outline-none focus:border-accent"
                />
              </div>
            </div>

            {/* Poster Popup Image */}
            <ImageUploadField
              label="Gambar Poster Popup (Rekomendasi 4:5 atau 9:16)"
              helper="Poster ini yang akan langsung muncul saat pengunjung pertama kali membuka website, lengkap dengan tombol arah ke Instagram."
              value={popupImageUrl}
              onChange={setPopupImageUrl}
              folder="hero"
              placeholder="Unggah gambar poster promo..."
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" disabled={isPending}>
                <TicketPercent className="h-4 w-4" />
                <span>
                  {blockingPromo
                    ? "Ganti & Aktifkan Promo Baru"
                    : "Simpan & Aktifkan Promo"}
                </span>
              </Button>
            </div>
          </fieldset>
        </form>
      </SectionCard>

      {/* History List */}
      <SectionCard
        title="Riwayat Kupon Promo"
        description="Daftar kupon yang pernah dibuat (hanya 1 kupon yang boleh aktif dalam satu waktu)."
      >
        {loadError ? (
          <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {loadError}
          </p>
        ) : null}
        {localCoupons.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-muted">
            Belum ada kupon promo tersimpan.
          </p>
        ) : (
          <div className="divide-y divide-hairline">
            {localCoupons.map((coupon) => {
              const expired = isCouponExpired(coupon, referenceTime);
              const running = isCouponCurrentlyRunning(coupon, referenceTime);
              return (
                <div
                  key={coupon.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-midnight px-2.5 py-0.5 font-mono text-xs font-semibold tracking-wider text-ice">
                        {coupon.code}
                      </span>
                      <span className="font-medium text-midnight">
                        {coupon.title}
                      </span>
                      {running ? (
                        <Badge tone="success">Aktif</Badge>
                      ) : expired ? (
                        <Badge tone="neutral">Kedaluwarsa</Badge>
                      ) : coupon.is_active ? (
                        <Badge tone="warning">Terjadwal</Badge>
                      ) : (
                        <Badge tone="neutral">Nonaktif</Badge>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted">
                      <strong>{formatCouponBenefit(coupon)}</strong> ·{" "}
                      {formatCouponScope(coupon, availableStyles)}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>s.d. {formatCouponExpiry(coupon.expires_at)} WIB</span>
                    </p>
                    {coupon.used_records && coupon.used_records.length > 0 ? (
                      <div className="mt-2 rounded-lg border border-hairline bg-paper p-2.5">
                        <p className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-deep">
                          Dipakai oleh ({coupon.used_records.length})
                        </p>
                        <div className="space-y-1">
                          {coupon.used_records.map((rec) => (
                            <div
                              key={`${coupon.id}-${rec.phone}`}
                              className="flex items-center justify-between gap-2 text-[11px]"
                            >
                              <span className="text-midnight">
                                <strong>{rec.client_label}</strong> ·{" "}
                                <span className="font-mono text-ink-muted">
                                  {rec.phone}
                                </span>
                              </span>
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() =>
                                  handleRemoveUsage(coupon.id, rec.phone)
                                }
                                className="text-[10px] font-medium text-red-700 hover:underline disabled:opacity-50"
                              >
                                Hapus
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!expired ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={
                          isPending ||
                          (!coupon.is_active &&
                            Boolean(blockingPromo) &&
                            blockingPromo?.id !== coupon.id)
                        }
                        onClick={() => handleToggle(coupon, !coupon.is_active)}
                      >
                        <Power className="h-3.5 w-3.5" />
                        <span>{coupon.is_active ? "Nonaktifkan" : "Aktifkan"}</span>
                      </Button>
                    ) : null}
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={isPending}
                      onClick={() => setPendingDelete(coupon)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <ConfirmDialog
        open={Boolean(replacePrompt)}
        title="Ganti promo yang sedang berjalan?"
        description={
          replacePrompt
            ? `Promo "${replacePrompt.activeCode}" masih aktif berjalan. Jika kamu melanjutkan, promo lama akan langsung dinonaktifkan otomatis dan diganti dengan "${code.trim().toUpperCase()}".`
            : ""
        }
        confirmLabel="Ya, Nonaktifkan & Ganti"
        cancelLabel="Batal"
        loading={isPending}
        onConfirm={() => submitPromo(true)}
        onClose={() => setReplacePrompt(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hapus kupon promo?"
        description={
          pendingDelete
            ? `Kupon "${pendingDelete.code}" akan dihapus permanen dan tidak bisa diklaim lagi di katalog.`
            : ""
        }
        confirmLabel="Ya, hapus"
        danger
        loading={isPending}
        onConfirm={handleDelete}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
