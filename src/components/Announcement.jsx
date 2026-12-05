import React from "react";
import { Truck, PackageCheck, FlaskConical } from "lucide-react";

const announcements = [
  {
    icon: Truck,
    text: "Same-day shipping before",
    highlight: "6pm ET",
  },
  {
    icon: PackageCheck,
    text: "Free shipping on orders",
    highlight: "$200+",
  },
  {
    icon: FlaskConical,
    text: "Research use only",
  },
];

function AnnouncementItems() {
  return announcements.map(({ icon: Icon, text, highlight }) => (
    <div
      key={text}
      className="flex shrink-0 items-center gap-2.5 whitespace-nowrap"
    >
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-blue/20 bg-blue/10">
        <Icon
          size={15}
          strokeWidth={1.8}
          className="text-blue"
          aria-hidden="true"
        />
      </span>

      <span className="text-xs font-medium text-white">{text}</span>

      {highlight && (
        <strong className="rounded-md bg-blue/15 px-2 py-0.5 text-xs font-bold text-blue">
          {highlight}
        </strong>
      )}
    </div>
  ));
}

export default function Announcement() {
  return (
    <aside
      aria-label="Store announcements"
      className="relative overflow-hidden border-b border-blue/20 bg-[linear-gradient(110deg,rgb(var(--ink)),rgb(var(--navy)),rgb(var(--ink)))] py-1.5"
    >
      {/* Desktop */}
      <div className="wrap hidden items-center justify-center gap-8 lg:flex">
        <AnnouncementItems />
      </div>

      {/* Mobile and Tablet */}
      <div className="overflow-hidden lg:hidden">
        <div className="announcement-track flex w-max">
          <div className="flex shrink-0 items-center gap-8 pr-8">
            <AnnouncementItems />
          </div>

          <div
            aria-hidden="true"
            className="flex shrink-0 items-center gap-8 pr-8"
          >
            <AnnouncementItems />
          </div>
        </div>
      </div>
    </aside>
  );
}
