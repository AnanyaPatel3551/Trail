export default function PhoneFrame({ children, overlay }) {
  return (
    <div className="min-h-dvh w-full bg-[#0A0C0E] min-[481px]:flex min-[481px]:items-center min-[481px]:justify-center min-[481px]:p-4 print-frame">
      <div className="relative flex min-h-dvh w-full flex-col overflow-hidden bg-bg text-text min-[481px]:h-[844px] min-[481px]:min-h-0 min-[481px]:w-[390px] min-[481px]:rounded-[28px] min-[481px]:border min-[481px]:border-border print-frame">
        {children}
        {overlay}
      </div>
    </div>
  );
}
