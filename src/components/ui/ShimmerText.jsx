"use client";

const ShimmerText = ({
    text = "LUMINOUS",
    color = "#0f172a",
    className = "",
}) => {
    const id = `shimmer-${color.replace(/[^a-zA-Z0-9_-]/g, "")}`;

    return (
        <span className={`${className} relative inline-block`}>
            <style>{`
                @keyframes ${id}-sweep {
                    0%   { background-position: -200% center; }
                    100% { background-position: 200% center; }
                }
                .${id} {
                    background: linear-gradient(
                        105deg,
                        rgba(15,23,42,0.75) 0%,
                        rgba(15,23,42,0.75) 35%,
                        rgba(8,145,178,1) 50%,
                        rgba(15,23,42,1) 58%,
                        rgba(15,23,42,0.75) 75%,
                        rgba(15,23,42,0.75) 100%
                    );
                    background-size: 200% auto;
                    -webkit-background-clip: text;
                    background-clip: text;
                    -webkit-text-fill-color: transparent;
                    animation: ${id}-sweep 3.5s linear infinite;
                }
            `}</style>
            <span className={`${id} inline-block`}>
                {text}
            </span>
        </span>
    );
};

export default ShimmerText;
