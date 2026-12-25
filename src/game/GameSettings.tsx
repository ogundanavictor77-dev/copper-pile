import { useState } from "react";

import { Switch } from "../components/ui/switch";
import { hapticsOn, setHaptics } from "./haptics";
import { isMuted, setMuted } from "./sound";

/** Sound and vibration switches, remembered on this device. Put it on the start screen or behind a settings button. */
export function GameSettings({ className = "" }: { className?: string }) {
  const [sound, setSound] = useState(() => !isMuted());
  const [buzz, setBuzz] = useState(() => hapticsOn());
  return (
    <div className={"space-y-3 " + className}>
      <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
        Sound
        <Switch
          checked={sound}
          onCheckedChange={(on: boolean) => {
            setMuted(!on);
            setSound(on);
          }}
        />
      </label>
      <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
        Vibration
        <Switch
          checked={buzz}
          onCheckedChange={(on: boolean) => {
            setHaptics(on);
            setBuzz(on);
          }}
        />
      </label>
    </div>
  );
}
