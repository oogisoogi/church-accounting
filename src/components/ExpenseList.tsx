"use client";

import { useState, useEffect, useCallback } from "react";
import { DEPARTMENT_FILTERS } from "@/lib/constants";

interface Expense {
  id: string;
  storeName: string;
  items: string;
  category: string;
  amount: number;
  department: string;
  date: string;
  memo: string;
}

export default function ExpenseList() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("전체");

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter !== "전체") params.set("department", filter);
      const res = await fetch(`/api/expenses?${params}`);
      const data = await res.json();
      if (data.success) setExpenses(data.expenses);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0);

  const categoryColor: Record<string, string> = {
    "식비": "bg-orange-100 text-orange-700",
    "교통비": "bg-blue-100 text-blue-700",
    "숙박비": "bg-purple-100 text-purple-700",
    "재료비": "bg-green-100 text-green-700",
    "인쇄/복사": "bg-yellow-100 text-yellow-700",
    "기타": "bg-gray-100 text-gray-700",
  };

  return (
    <div className="space-y-4">
      {/* 필터 */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {DEPARTMENT_FILTERS.map((d) => (
          <button
            key={d}
            onClick={() => setFilter(d)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
              filter === d
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-600 border border-gray-300"
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {/* 합계 */}
      <div className="bg-blue-600 text-white rounded-xl p-4 shadow-sm">
        <p className="text-sm opacity-80">
          {filter === "전체" ? "전체" : filter} 지출 합계
        </p>
        <p className="text-2xl font-bold mt-1">
          {totalAmount.toLocaleString()}원
        </p>
        <p className="text-xs opacity-70 mt-1">{expenses.length}건</p>
      </div>

      {/* 내역 목록 */}
      {loading ? (
        <div className="text-center py-8 text-gray-400">불러오는 중...</div>
      ) : expenses.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          등록된 지출 내역이 없습니다.
        </div>
      ) : (
        <div className="space-y-2">
          {expenses.map((expense) => (
            <div
              key={expense.id}
              className="bg-white rounded-xl p-4 shadow-sm border border-gray-100"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-gray-800">
                      {expense.storeName}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        categoryColor[expense.category] || categoryColor["기타"]
                      }`}
                    >
                      {expense.category}
                    </span>
                  </div>
                  {expense.items && (
                    <p className="text-sm text-gray-500">{expense.items}</p>
                  )}
                  <div className="flex gap-3 mt-1.5 text-xs text-gray-400">
                    <span>{expense.date}</span>
                    <span className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-500">
                      {expense.department}
                    </span>
                  </div>
                  {expense.memo && (
                    <p className="text-xs text-gray-400 mt-1">
                      {expense.memo}
                    </p>
                  )}
                </div>
                <span className="font-bold text-gray-800 whitespace-nowrap ml-3">
                  {expense.amount.toLocaleString()}원
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
