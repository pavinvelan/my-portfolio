import { motion } from "framer-motion";

export const StrokeFill = ({
    text = "Elegance",
    duration = 3,
}) => {
    return (
        <div className="w-full flex items-center justify-start overflow-hidden py-1 sm:py-2">
            <svg
                viewBox="0 0 880 120"
                preserveAspectRatio="xMinYMid meet"
                className="w-full max-w-4xl h-auto"
            >
                <motion.text
                    x="0"
                    y="55%"
                    textAnchor="start"
                    dominantBaseline="middle"
                    strokeWidth="1.5"
                    className="font-[900] text-[68px] sm:text-7xl uppercase tracking-[0.08em] sm:tracking-widest stroke-[#0f172a] fill-transparent"
                    initial={{ strokeDasharray: 1000, strokeDashoffset: 1000 }}
                    animate={{ strokeDashoffset: 0, fill: "#0f172a" }}
                    transition={{
                        duration,
                        ease: "easeInOut",
                        fill: { delay: duration * 0.67, duration: duration * 0.33, ease: "easeIn" },
                    }}
                >
                    {text}
                </motion.text>
            </svg>
        </div>
    );
};
