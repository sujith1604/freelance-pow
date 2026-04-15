import React from "react";
import { Home, LayoutDashboard, Users, User } from "lucide-react";

function Sidebar({ setPage }) {
  return (
    <div className="w-64 bg-white shadow-lg h-screen p-6 fixed">
      
      <h2 className="text-2xl font-bold text-green-500 mb-10">
        FreelancePoW
      </h2>

      <div className="flex flex-col gap-6 text-gray-700">

        <button
          onClick={() => setPage("home")}
          className="flex items-center gap-3 hover:text-green-500 transition"
        >
          <Home size={20} /> Home
        </button>

        <button
          onClick={() => setPage("dashboard")}
          className="flex items-center gap-3 hover:text-green-500 transition"
        >
          <LayoutDashboard size={20} /> Dashboard
        </button>

        <button
          onClick={() => setPage("users")}
          className="flex items-center gap-3 hover:text-green-500 transition"
        >
          <Users size={20} /> Users
        </button>

        <button
          onClick={() => setPage("profile")}
          className="flex items-center gap-3 hover:text-green-500 transition"
        >
          <User size={20} /> Profile
        </button>

      </div>
    </div>
  );
}

export default Sidebar;