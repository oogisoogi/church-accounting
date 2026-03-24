"use client";

import { useState } from "react";
import ExpenseForm from "@/components/ExpenseForm";
import ExpenseList from "@/components/ExpenseList";
import Dashboard from "@/components/Dashboard";

type Tab = "input" | "list" | "dashboard";

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("input");

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-blue-600 text-white px-4 py-4 shadow-md">
        <h1 className="text-xl font-bold text-center">
          ⛪ 여름수련회 회계
        </h1>
      </header>

      {/* Tab Navigation */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="flex">
          {[
            { key: "input" as Tab, label: "지출 입력" },
            { key: "list" as Tab, label: "내역 조회" },
            { key: "dashboard" as Tab, label: "대시보드" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-lg mx-auto p-4">
        {activeTab === "input" && <ExpenseForm />}
        {activeTab === "list" && <ExpenseList />}
        {activeTab === "dashboard" && <Dashboard />}
      </main>
    </div>
  );
}
