import React from 'react';

export default function Footer() {
  return (
    <footer className="border-t border-gray-900 bg-gray-950 py-8 px-6 text-center text-gray-500 text-sm mt-auto">
      <div className="flex flex-col md:flex-row justify-between items-center max-w-7xl mx-auto gap-4">
        <p className="font-mono text-xs">
          © {new Date().getFullYear()} AETHER REGISTRY. ALL RIGHTS RESERVED.
        </p>
        <div className="flex gap-6 text-xs text-gray-400">
          <a href="#" className="hover:text-cyan-400 transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-cyan-400 transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-cyan-400 transition-colors">Documentation</a>
        </div>
      </div>
    </footer>
  );
}
