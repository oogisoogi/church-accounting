"use client";

import { useState, useRef, useEffect } from "react";
import { DEPARTMENTS, CATEGORIES } from "@/lib/constants";

export default function ExpenseForm() {
  const [form, setForm] = useState<{
    storeName: string;
    items: string;
    category: string;
    amount: string;
    department: string;
    date: string;
    memo: string;
  }>({
    storeName: "",
    items: "",
    category: CATEGORIES[0],
    amount: "",
    department: DEPARTMENTS[0],
    date: new Date().toISOString().split("T")[0],
    memo: "",
  });
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isInAppBrowser = () => {
    const ua = navigator.userAgent || "";
    const isIOS = /iPhone|iPad|iPod/.test(ua);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|OPiOS|EdgiOS/.test(ua);
    return isIOS && (!isSafari || /FBAN|FBAV|Instagram|Line|Notion/.test(ua));
  };

  const openInSafari = () => {
    const url = window.location.href;
    // x-safari-https:// 스킴으로 Safari 열기 시도
    const safariUrl = url.replace(/^https:\/\//, "x-safari-https://");
    window.location.href = safariUrl;
  };

  const openCamera = () => {
    if (isInAppBrowser()) {
      openInSafari();
      return;
    }
    const input = fileInputRef.current;
    if (!input) return;
    input.setAttribute("capture", "environment");
    input.click();
  };

  const openGallery = () => {
    const input = fileInputRef.current;
    if (!input) return;
    input.removeAttribute("capture");
    input.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptFile(file);
    setPreview(URL.createObjectURL(file));
  };

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const handleScanReceipt = async () => {
    if (!receiptFile) return;
    setIsScanning(true);
    setMessage(null);

    try {
      const formData = new FormData();
      formData.append("receipt", receiptFile);

      const res = await fetch("/api/ocr", { method: "POST", body: formData });
      const result = await res.json();

      if (result.success) {
        setForm((prev) => ({
          ...prev,
          storeName: result.data.storeName || prev.storeName,
          items: result.data.items || prev.items,
          category: result.data.category || prev.category,
          amount: result.data.amount?.toString() || prev.amount,
          date: result.data.date || prev.date,
        }));
        setMessage({ type: "success", text: "영수증 인식 완료! 내용을 확인해주세요." });
      } else {
        setMessage({ type: "error", text: "영수증 인식 실패: " + result.error });
      }
    } catch {
      setMessage({ type: "error", text: "영수증 인식 중 오류가 발생했습니다." });
    } finally {
      setIsScanning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.storeName || !form.amount) {
      setMessage({ type: "error", text: "상호명과 금액은 필수입니다." });
      return;
    }
    setIsSubmitting(true);
    setMessage(null);

    try {
      // Upload receipt image first if available
      let receiptUrl = "";
      if (receiptFile) {
        const uploadData = new FormData();
        uploadData.append("file", receiptFile);
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        const uploadResult = await uploadRes.json();
        if (uploadResult.success) {
          receiptUrl = uploadResult.url;
        }
      }

      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount),
          receiptUrl,
        }),
      });
      const result = await res.json();

      if (result.success) {
        setMessage({ type: "success", text: "지출 내역이 등록되었습니다!" });
        setForm({
          storeName: "",
          items: "",
          category: CATEGORIES[0],
          amount: "",
          department: form.department,
          date: new Date().toISOString().split("T")[0],
          memo: "",
        });
        setReceiptFile(null);
        setPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } else {
        setMessage({ type: "error", text: "등록 실패: " + result.error });
      }
    } catch {
      setMessage({ type: "error", text: "등록 중 오류가 발생했습니다." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* 영수증 촬영/업로드 */}
      <div className="bg-white rounded-xl shadow-sm p-4 space-y-3">
        <h2 className="font-semibold text-gray-800">영수증 촬영</h2>

        {/* Single file input - capture attribute set dynamically */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
        />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={openCamera}
            className="flex-1 flex items-center justify-center gap-2 bg-blue-50 text-blue-600 border-2 border-dashed border-blue-300 rounded-lg py-4 active:bg-blue-100 transition-colors"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="text-sm font-medium">카메라 촬영</span>
          </button>
          <button
            type="button"
            onClick={openGallery}
            className="flex-1 flex items-center justify-center gap-2 bg-gray-50 text-gray-600 border-2 border-dashed border-gray-300 rounded-lg py-4 active:bg-gray-100 transition-colors"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span className="text-sm font-medium">갤러리 선택</span>
          </button>
        </div>

        {preview && (
          <div className="relative">
            <img
              src={preview}
              alt="영수증 미리보기"
              className="w-full max-h-48 object-contain rounded-lg bg-gray-100"
            />
            <button
              type="button"
              onClick={handleScanReceipt}
              disabled={isScanning}
              className="mt-2 w-full bg-green-500 text-white py-2.5 rounded-lg font-medium hover:bg-green-600 disabled:bg-gray-400 transition-colors"
            >
              {isScanning ? "분석 중..." : "자동 인식하기"}
            </button>
          </div>
        )}
      </div>

      {/* 메시지 */}
      {message && (
        <div
          className={`p-3 rounded-lg text-sm font-medium ${
            message.type === "success"
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* 입력 필드 */}
      <div className="bg-white rounded-xl shadow-sm p-4 space-y-3">
        <h2 className="font-semibold text-gray-800">지출 정보</h2>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              집행부서 *
            </label>
            <select
              value={form.department}
              onChange={(e) =>
                setForm({ ...form, department: e.target.value })
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              집행날짜 *
            </label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            상호명 *
          </label>
          <input
            type="text"
            value={form.storeName}
            onChange={(e) => setForm({ ...form, storeName: e.target.value })}
            placeholder="예: GS25, 이마트"
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            구매내역
          </label>
          <input
            type="text"
            value={form.items}
            onChange={(e) => setForm({ ...form, items: e.target.value })}
            placeholder="예: 생수 30개, 과자 10봉지"
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              분류
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              금액(원) *
            </label>
            <input
              type="number"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="0"
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            메모
          </label>
          <input
            type="text"
            value={form.memo}
            onChange={(e) => setForm({ ...form, memo: e.target.value })}
            placeholder="추가 메모 (선택)"
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm"
          />
        </div>
      </div>

      {/* 제출 버튼 */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold text-base hover:bg-blue-700 disabled:bg-gray-400 transition-colors shadow-sm"
      >
        {isSubmitting ? "등록 중..." : "지출 등록"}
      </button>
    </form>
  );
}
