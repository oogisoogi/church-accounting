"use client";

import { useState, useEffect } from "react";

interface Summary {
  totalAmount: number;
  count: number;
  byDepartment: Record<string, number>;
  byCategory: Record<string, number>;
}

export default function Dashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [setupMsg, setSetupMsg] = useState("");

  useEffect(() => {
    fetchSummary();
  }, []);

  const fetchSummary = async () => {
    try {
      const res = await fetch("/api/summary");
      const data = await res.json();
      if (data.success) setSummary(data.summary);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleSetup = async () => {
    const ok = window.confirm(
      "주의: Notion DB의 select 옵션(분류·부서)이 기본값으로 덮어쓰기될 수 있습니다.\n\n이미 운영 중인 DB라면 실행하지 마세요. 계속하시겠습니까?"
    );
    if (!ok) return;
    setSetupMsg("설정 중...");
    try {
      const res = await fetch("/api/setup", { method: "POST" });
      const data = await res.json();
      setSetupMsg(
        data.success
          ? "Notion DB 설정 완료!"
          : "설정 실패: " + data.error
      );
    } catch {
      setSetupMsg("설정 중 오류가 발생했습니다.");
    }
  };

  const departmentColors: Record<string, string> = {
    "아동부": "bg-blue-500",
    "중등부": "bg-purple-500",
    "고등부": "bg-orange-500",
    "기타": "bg-gray-500",
  };

  const categoryColors: Record<string, string> = {
    "식비": "bg-orange-400",
    "교통비": "bg-blue-400",
    "숙박비": "bg-purple-400",
    "재료비": "bg-green-400",
    "인쇄/복사": "bg-yellow-400",
    "기타": "bg-gray-400",
  };

  if (loading) {
    return (
      <div className="text-center py-8 text-gray-400">불러오는 중...</div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 총 지출 */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl p-5 shadow-sm">
        <p className="text-sm opacity-80">총 지출 금액</p>
        <p className="text-3xl font-bold mt-1">
          {(summary?.totalAmount || 0).toLocaleString()}원
        </p>
        <p className="text-xs opacity-70 mt-2">
          총 {summary?.count || 0}건의 지출
        </p>
      </div>

      {/* 부서별 지출 */}
      {summary && Object.keys(summary.byDepartment).length > 0 && (
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <h3 className="font-semibold text-gray-800 mb-3">부서별 지출</h3>
          <div className="space-y-2">
            {Object.entries(summary.byDepartment)
              .sort(([, a], [, b]) => b - a)
              .map(([dept, amount]) => {
                const percentage =
                  summary.totalAmount > 0
                    ? (amount / summary.totalAmount) * 100
                    : 0;
                return (
                  <div key={dept}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">{dept}</span>
                      <span className="font-medium">
                        {amount.toLocaleString()}원
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          departmentColors[dept] || "bg-gray-500"
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* 분류별 지출 */}
      {summary && Object.keys(summary.byCategory).length > 0 && (
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <h3 className="font-semibold text-gray-800 mb-3">분류별 지출</h3>
          <div className="space-y-2">
            {Object.entries(summary.byCategory)
              .sort(([, a], [, b]) => b - a)
              .map(([cat, amount]) => {
                const percentage =
                  summary.totalAmount > 0
                    ? (amount / summary.totalAmount) * 100
                    : 0;
                return (
                  <div key={cat}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">{cat}</span>
                      <span className="font-medium">
                        {amount.toLocaleString()}원
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          categoryColors[cat] || "bg-gray-500"
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* DB 설정 버튼 */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <h3 className="font-semibold text-gray-800 mb-2">Notion DB 설정</h3>
        <p className="text-xs text-gray-500 mb-3">
          최초 1회만 실행하세요. 이미 운영 중인 DB에 실행하면 select 옵션이
          초기화될 수 있습니다.
        </p>
        <button
          onClick={handleSetup}
          className="w-full bg-gray-800 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-gray-900 transition-colors"
        >
          Notion DB 초기 설정
        </button>
        {setupMsg && (
          <p className="text-xs text-center mt-2 text-gray-600">{setupMsg}</p>
        )}
      </div>
    </div>
  );
}
