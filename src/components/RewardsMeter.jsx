import React from "react";
import { Check, Droplet, Truck, Zap } from "lucide-react";
import { money } from "../data/products";
import { REWARDS, meterProgress, nextReward } from "../data/rewards";

const ICONS = { shipping: Truck, bac: Droplet, "next-day": Zap };

// Free shipping at $200, free BAC water at $450, next-day shipping at $800.
export default function RewardsMeter({ goods }) {
  const next = nextReward(goods);
  const progress = meterProgress(goods);
  const all = !next;

  return (
    <div className={`ship-meter rewards-meter${all ? " is-unlocked" : ""}`}>
      <p className="text-[13.5px] font-semibold leading-snug text-ink" aria-live="polite">
        {all ? (
          <>
            You've unlocked <span className="text-blue-deep">every reward!</span>
          </>
        ) : goods === 0 ? (
          <>
            Free shipping on orders <span className="text-blue-deep">{money(next.at)}+</span>
          </>
        ) : (
          <>
            You're <span className="tnum text-blue-deep">{money(next.at - goods)}</span> away from{" "}
            {next.title}
          </>
        )}
      </p>

      <div
        role="progressbar"
        aria-label="Order rewards progress"
        aria-valuenow={Math.round(Math.min(goods, REWARDS.at(-1).at))}
        aria-valuemin={0}
        aria-valuemax={REWARDS.at(-1).at}
        aria-valuetext={`${money(goods)} of ${money(REWARDS.at(-1).at)}`}
        className="rewards-track"
      >
        <span className="ship-bar" style={{ width: `${progress}%` }} />
        {REWARDS.map((reward, index) => {
          const Icon = ICONS[reward.key];
          const won = goods >= reward.at;
          return (
            <span
              key={reward.key}
              className={`rewards-stop${won ? " is-won" : ""}`}
              style={{ left: `${((index + 1) / REWARDS.length) * 100}%` }}
              aria-hidden="true"
            >
              {won ? <Check size={13} strokeWidth={3} /> : <Icon size={13} strokeWidth={2.2} />}
            </span>
          );
        })}
      </div>

      <ol className="rewards-labels">
        {REWARDS.map((reward) => (
          <li key={reward.key} className={goods >= reward.at ? "is-won" : undefined}>
            <strong className="tnum">{money(reward.at).replace(".00", "")}</strong>
            {reward.label}
          </li>
        ))}
      </ol>
    </div>
  );
}
