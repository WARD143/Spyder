'use client';

import React, { useState } from 'react';
import { apiGet, apiPost } from '@/lib/api';
import { Play, Sparkles, AlertCircle, CheckCircle2, ArrowRight, ShieldCheck, DollarSign, Cpu } from 'lucide-react';
import Link from 'next/link';

export default function DemoSandboxPage() {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Data State
  const [service, setService] = useState<any>(null);
  const [providerWallet, setProviderWallet] = useState('');
  const [inputText, setInputText] = useState('Hello World');
  const [challenge, setChallenge] = useState<any>(null);
  const [txId, setTxId] = useState('');
  const [responseOutput, setResponseOutput] = useState<any>(null);

  // Step 1: Trigger API Setup
  const handleSetup = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiGet('/demo/setup');
      if (res.status === 'success') {
        setService(res.data.service);
        setProviderWallet(res.data.providerWallet);
        setStep(2);
      }
    } catch (err: any) {
      setError(err.message || 'Setup initialization failed.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Trigger Sandbox Invocation (Without payment, expecting 402)
  const handleInitialCall = async () => {
    setLoading(true);
    setError(null);
    try {
      // Direct call using apiPost without txId to trigger 402 error status code.
      // Since request() wrapper throws error for non-ok responses, we will handle it in the catch block!
      const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${BACKEND_URL}/demo/invoke`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          serviceId: service.id
        })
      });

      const resData = await response.json();
      if (response.status === 402) {
        setChallenge(resData.challenge);
        setStep(3);
      } else {
        throw new Error(resData.message || 'Expected HTTP 402 challenge but got response.');
      }
    } catch (err: any) {
      if (err.message && err.message.includes('402')) {
        // Fallback parse if needed
      } else {
        setError(err.message || 'Failed during gateway invocation challenge.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Sign & Pay (Generates transaction receipt ID)
  const handleSignPayment = async () => {
    setLoading(true);
    // Simulate signing on Algorand testnet
    setTimeout(() => {
      const simulatedHash = 'sim_tx_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      setTxId(simulatedHash);
      setStep(4);
      setLoading(false);
    }, 1500);
  };

  // Step 4: Submit Verification Proof
  const handleVerify = async () => {
    setLoading(true);
    setError(null);
    try {
      const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${BACKEND_URL}/demo/invoke`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-402-TxID': txId
        },
        body: JSON.stringify({
          text: inputText,
          serviceId: service.id
        })
      });

      const resData = await response.json();
      if (response.ok) {
        setResponseOutput(resData.data);
        setStep(5);
      } else {
        throw new Error(resData.message || 'Verification rejected by Algorand node validator.');
      }
    } catch (err: any) {
      setError(err.message || 'Verification failure.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setService(null);
    setChallenge(null);
    setTxId('');
    setResponseOutput(null);
    setError(null);
  };

  return (
    <div className="container mx-auto px-6 py-10 max-w-4xl">
      <div className="border-b border-gray-800 pb-6 mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight font-mono">HACKATHON DEMO SANDBOX</h1>
          <p className="text-sm text-gray-400 mt-1">
            Step-by-step walkthrough simulating provider registry, x402 invoice routing, and Algorand on-chain settlement.
          </p>
        </div>
        <button
          onClick={handleReset}
          className="text-xs font-mono font-bold text-gray-500 hover:text-white"
        >
          [ RESET SANDBOX ]
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-950/50 border border-rose-500/30 text-rose-200 rounded-xl text-xs font-mono mb-8">
          CRITICAL ERROR: {error}
        </div>
      )}

      {/* Progress Wizard */}
      <div className="flex justify-between items-center gap-2 mb-10 overflow-x-auto pb-2">
        {[
          { num: 1, label: 'Seeding Catalog' },
          { num: 2, label: '402 Gating Challenge' },
          { num: 3, label: 'Algo Payment Sign' },
          { num: 4, label: 'Verify Receipt' },
          { num: 5, label: 'Earning Analytics' }
        ].map((s) => (
          <div key={s.num} className="flex items-center gap-2 shrink-0">
            <span
              className={`w-6 h-6 rounded-full text-xs font-mono font-bold flex items-center justify-center border ${
                step >= s.num
                  ? 'bg-cyan-950 text-cyan-400 border-cyan-400/50 shadow-[0_0_8px_rgba(34,211,238,0.2)]'
                  : 'bg-gray-900 text-gray-500 border-gray-800'
              }`}
            >
              {s.num}
            </span>
            <span className={`text-[11px] font-mono font-bold ${step >= s.num ? 'text-white' : 'text-gray-500'}`}>
              {s.label}
            </span>
            {s.num < 5 && <ArrowRight className="w-3.5 h-3.5 text-gray-700" />}
          </div>
        ))}
      </div>

      {/* Steps Content Area */}
      <div className="p-8 bg-gray-900/10 border border-gray-800 rounded-2xl">
        {step === 1 && (
          <div className="flex flex-col gap-6">
            <div className="flex gap-4 items-start">
              <div className="p-3 bg-cyan-950/30 border border-cyan-500/20 text-cyan-400 rounded-xl shrink-0">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold font-mono text-white uppercase">Step 1: Bootstrap Translation service registry</h2>
                <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                  Bootstraps a provider profile, maps the Language category, and registers the "Core Translation API" priced at 10,000,000 microAlgos (10 ALGO) to the registry index catalog.
                </p>
              </div>
            </div>

            <button
              onClick={handleSetup}
              disabled={loading}
              className="bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-gray-950 font-mono font-bold text-xs py-3 rounded-lg flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(34,211,238,0.2)] cursor-pointer"
            >
              {loading ? 'SEEDING DATABASE CATALOG...' : 'INITIALIZE DEMO SETUP'}
              <Sparkles className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 2 && service && (
          <div className="flex flex-col gap-6">
            <h2 className="text-lg font-bold font-mono text-white uppercase">Step 2: Gated Gateway Call Challenge</h2>
            <p className="text-xs text-gray-400 leading-relaxed">
              We invoke the API gateway translation endpoint. Because this service is gated by the x402 payment schema and we have not attached a payment token, the gateway will return an HTTP 402 challenge.
            </p>

            <div className="p-4 bg-gray-950 border border-gray-850 rounded-xl flex flex-col gap-3 font-mono text-xs">
              <div className="flex justify-between border-b border-gray-900 pb-2">
                <span className="text-gray-500">SERVICE NAME:</span>
                <span className="text-white font-bold">{service.name}</span>
              </div>
              <div className="flex justify-between border-b border-gray-900 pb-2">
                <span className="text-gray-500">ENDPOINT URL:</span>
                <span className="text-cyan-400 select-all">{service.endpoint}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">BILLING RATE:</span>
                <span className="text-emerald-400 font-bold">10.0 ALGO (10,000,000 microAlgos)</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[10px] font-mono font-bold text-gray-500 uppercase">Input Payload Text</label>
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="bg-gray-950 border border-gray-800 rounded-lg px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-sans"
              />
            </div>

            <button
              onClick={handleInitialCall}
              disabled={loading}
              className="bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-gray-950 font-mono font-bold text-xs py-3 rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? 'INVOKING ENDPOINT...' : 'TRIGGER SECURE INVOCATION'}
              <Play className="w-4 h-4 fill-current" />
            </button>
          </div>
        )}

        {step === 3 && challenge && (
          <div className="flex flex-col gap-6">
            <div className="flex gap-3 items-start p-4 bg-amber-950/20 border border-amber-500/20 text-amber-200 rounded-xl">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <div className="text-xs leading-relaxed">
                <strong className="block font-bold">INTERCEPTED: HTTP 402 PAYMENT REQUIRED CHALLENGE</strong>
                The API gateway rejected request and demanded an Algorand transaction receipt matching the payment parameters.
              </div>
            </div>

            <div className="p-5 bg-gray-950 border border-gray-850 rounded-xl flex flex-col gap-3 font-mono text-xs">
              <div className="flex justify-between border-b border-gray-900 pb-2">
                <span className="text-gray-500">INVOICED AMOUNT:</span>
                <span className="text-white font-bold">{(Number(challenge.priceMicroAlgos)/1000000)} ALGO</span>
              </div>
              <div className="flex justify-between border-b border-gray-900 pb-2">
                <span className="text-gray-500">RECEIVER ADDRESS:</span>
                <span className="text-white text-[11px] truncate max-w-[250px]">{challenge.receiverAddress}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">CHALLENGE MEMO:</span>
                <span className="text-amber-400 font-bold select-all">{challenge.invoiceNote}</span>
              </div>
            </div>

            <button
              onClick={handleSignPayment}
              disabled={loading}
              className="bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-gray-950 font-mono font-bold text-xs py-3 rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? 'SIGNING TRANSACTION IN WALLET...' : 'SIGN & SUBMIT MICRO-PAYMENT'}
              <ShieldCheck className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 4 && txId && (
          <div className="flex flex-col gap-6">
            <h2 className="text-lg font-bold font-mono text-white uppercase">Step 4: Verify On-Chain Receipt Proof</h2>
            <p className="text-xs text-gray-400 leading-relaxed">
              We obtained a confirmed transaction signature from the Algorand testnet ledger. We now re-submit our gateway call, attaching this receipt ID inside the <code className="text-cyan-400 font-mono">X-402-TxID</code> header.
            </p>

            <div className="p-4 bg-gray-950 border border-gray-850 rounded-xl flex flex-col gap-2 font-mono text-xs">
              <span className="text-gray-500">TRANSACTION ID:</span>
              <span className="text-emerald-400 font-bold text-xs select-all truncate block">{txId}</span>
            </div>

            <button
              onClick={handleVerify}
              disabled={loading}
              className="bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-gray-950 font-mono font-bold text-xs py-3 rounded-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? 'VERIFYING RECEIPT ON-CHAIN...' : 'SUBMIT TRANSACTION FOR VERIFICATION'}
              <CheckCircle2 className="w-4 h-4" />
            </button>
          </div>
        )}

        {step === 5 && responseOutput && (
          <div className="flex flex-col gap-6">
            <div className="flex gap-3 items-start p-4 bg-emerald-950/20 border border-emerald-500/20 text-emerald-200 rounded-xl">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <div className="text-xs leading-relaxed">
                <strong className="block font-bold">TRANSACTION VERIFIED SUCCESSFULLY</strong>
                Algorand validator accepted the proof receipt. Gated resource unlocked and response returned.
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-950 border border-gray-850 rounded-xl flex flex-col gap-2">
                <span className="text-[10px] text-gray-500 font-mono block uppercase">Original Text Input</span>
                <span className="text-sm font-semibold text-white">{responseOutput.originalText}</span>
              </div>
              <div className="p-4 bg-gray-950 border border-gray-850 rounded-xl flex flex-col gap-2 border-emerald-500/20 bg-emerald-950/5">
                <span className="text-[10px] text-emerald-500 font-mono block uppercase">Translated Text Output</span>
                <span className="text-sm font-extrabold text-emerald-400 font-mono">{responseOutput.translatedText}</span>
              </div>
            </div>

            <div className="border-t border-gray-800/60 pt-6 flex justify-between items-center">
              <Link
                href="/analytics"
                className="text-xs font-mono font-bold text-cyan-400 hover:underline flex items-center gap-1.5"
              >
                <DollarSign className="w-4 h-4" />
                [ VIEW UPDATED EARNINGS ANALYTICS ]
              </Link>

              <button
                onClick={handleReset}
                className="text-xs font-mono font-bold text-gray-500 hover:text-white"
              >
                [ RUN DEMO AGAIN ]
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
