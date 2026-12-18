import React from 'react';

export default function HealthTips() {
    const sections = [
        {
            title: "Before Donation (Preparation)",
            tag: "24h - 3h Prior",
            color: "border-blue-500/30 bg-blue-500/5",
            badgeColor: "text-blue-400 bg-blue-500/10",
            tips: [
                { label: "Rest Well", desc: "Get 7 to 9 hours of uninterrupted sleep the night before your donation." },
                { label: "Balanced Light Meal", desc: "Eat a healthy meal 2–3 hours before. Avoid greasy or fried food to ensure clear test samples." },
                { label: "Iron-Rich Foods", desc: "Prioritize spinach, beans, nuts, and lentils paired with vitamin C for optimal absorption." },
                { label: "Generous Hydration", desc: "Drink an extra 500 ml (2 large glasses) of water right before arriving at the center." },
                { label: "Substances to Avoid", desc: "Skip alcohol for 24 hours prior. Avoid caffeine and smoking for at least 3 hours." },
                { label: "Attire", desc: "Wear comfortable, loose clothing with sleeves that roll up smoothly past the elbow." }
            ]
        },
        {
            title: "During Donation",
            tag: "On-Site Care",
            color: "border-emerald-500/30 bg-emerald-500/5",
            badgeColor: "text-emerald-400 bg-emerald-500/10",
            tips: [
                { label: "Clear Communication", desc: "Inform clinical staff immediately if you feel nervous, warm, or lightheaded." },
                { label: "Applied Muscle Tension", desc: "Cross your legs and gently clench thigh and abdominal muscles in 5-second intervals to maintain blood pressure." },
                { label: "Stay Relaxed", desc: "Breathe steadily. The actual whole blood collection takes only 8–10 minutes." }
            ]
        },
        {
            title: "After Donation (Recovery)",
            tag: "Next 24 Hours",
            color: "border-red-500/30 bg-red-500/5",
            badgeColor: "text-red-400 bg-red-500/10",
            tips: [
                { label: "Mandatory Rest", desc: "Remain seated in the observation lounge for 10–15 minutes before standing up." },
                { label: "Recovery Snack", desc: "Consume the provided juice and biscuits to restore blood sugar levels." },
                { label: "Bandage Care", desc: "Keep the adhesive strip dry and secure for at least 4 to 6 hours." },
                { label: "Physical Activity", desc: "Avoid heavy gym workouts, running, or strenuous lifting for the remainder of the day." },
                { label: "Replenish Fluids", desc: "Drink an additional 1 liter (4 glasses) of fluids over the next 24 hours." }
            ]
        }
    ];

    return (
        <div className="min-h-screen bg-[#0d0f12] text-gray-200 py-10 px-4 md:px-8">
            <div className="max-w-5xl mx-auto">
                {/* Header Container */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-8 pb-6 border-b border-neutral-800/80">
                    {/* Left Column on Desktop / Centered Column on Mobile */}
                    <div className="flex flex-col items-center md:items-start text-center md:text-left max-w-xl">
                        {/* Mobile Avatar Badge (Visible only on mobile screens, placed above the title) */}
                        <div className="relative mb-4 md:hidden">
                            <div className="absolute inset-0 rounded-full bg-red-600/30 blur-md"></div>
                            <div className="relative w-20 h-20 rounded-full p-1.5 flex items-center justify-center bg-[#121215] border-2 border-red-500 shadow-[0_0_18px_rgba(239,68,68,0.35)]">
                                <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-white/5">
                                    <img
                                        src="/bimages.png"
                                        alt="LifePulse Guidelines"
                                        className="w-full h-full object-contain p-0.5 filter drop-shadow-[0_2px_6px_rgba(239,68,68,0.35)]"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Category Tag */}
                        <span className="text-[11px] md:text-xs uppercase tracking-wider text-red-500 font-semibold bg-red-500/10 px-3 py-1 rounded-full">
                            Clinical Guidelines
                        </span>

                        {/* Title */}
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white mt-3 tracking-tight leading-snug">
                            Donor Health & Care Protocol
                        </h1>

                        {/* Description */}
                        <p className="text-xs sm:text-sm text-gray-400 mt-2 leading-relaxed max-w-lg">
                            Essential preparation, clinical care steps, and recovery routines designed to keep donors safe and energized while saving lives.
                        </p>
                    </div>

                    {/* Desktop Avatar Element (Visible only on medium/large screens, floats on the right) */}
                    <div className="hidden md:flex relative items-center justify-center shrink-0">
                        {/* Subtle ambient glow */}
                        <div className="absolute inset-0 rounded-full bg-red-600/30 blur-lg animate-pulse"></div>

                        {/* Scaled-down circle */}
                        <div className="relative w-28 h-28 lg:w-32 lg:h-32 rounded-full p-2 flex items-center justify-center bg-[#121215] border-2 border-red-500 shadow-[0_0_22px_rgba(239,68,68,0.4)]">
                            <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-white/5">
                                <img
                                    src="/bimages.png"
                                    alt="Blood Donation Procedure"
                                    className="w-full h-full object-contain p-1 filter drop-shadow-[0_2px_8px_rgba(239,68,68,0.35)] transition-transform duration-300 hover:scale-105"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3 Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {sections.map((sec, i) => (
                        <div
                            key={i}
                            className={`rounded-xl border ${sec.color} p-6 flex flex-col justify-between backdrop-blur-sm`}
                        >
                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <h2 className="text-lg font-semibold text-white">{sec.title}</h2>
                                    <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${sec.badgeColor}`}>
                                        {sec.tag}
                                    </span>
                                </div>
                                <div className="space-y-4">
                                    {sec.tips.map((item, idx) => (
                                        <div key={idx} className="border-l-2 border-neutral-700/60 pl-3">
                                            <p className="text-xs font-semibold text-gray-200">{item.label}</p>
                                            <p className="text-[12px] text-gray-400 leading-relaxed mt-0.5">{item.desc}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Temporary Deferrals Banner */}
                <div className="mt-8 rounded-xl border border-neutral-800 bg-neutral-900/60 p-6">
                    <h3 className="text-base font-semibold text-white mb-2">When Should You Postpone Donating?</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs text-gray-400 mt-4">
                        <div className="p-3 rounded-lg bg-neutral-950/60 border border-neutral-800">
                            <span className="font-semibold text-red-400 block mb-1">Tattoos & Piercings</span>
                            Wait 6 months after receiving a new tattoo or body piercing.
                        </div>
                        <div className="p-3 rounded-lg bg-neutral-950/60 border border-neutral-800">
                            <span className="font-semibold text-red-400 block mb-1">Cold, Fever & Flu</span>
                            Wait 14 days after full recovery and completing any antibiotic course.
                        </div>
                        <div className="p-3 rounded-lg bg-neutral-950/60 border border-neutral-800">
                            <span className="font-semibold text-red-400 block mb-1">Pregnancy</span>
                            Deferred throughout pregnancy and for 6 months post-delivery.
                        </div>
                        <div className="p-3 rounded-lg bg-neutral-950/60 border border-neutral-800">
                            <span className="font-semibold text-red-400 block mb-1">Recent Surgery</span>
                            Wait 6 to 12 months depending on the procedure and blood transfusion history.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}