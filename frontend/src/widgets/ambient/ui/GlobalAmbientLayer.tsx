import { useMemo } from 'react';
import { useAppSelector } from '@/app/providers/store/hooks';
import { selectPlayerStatus } from '@/entities/player/model/player.selectors';
import { cn } from '@/shared/lib/cn';
import { selectAmbientTrack } from '@/widgets/ambient/model/ambient.selectors';
import type { AmbientProfile } from '@/widgets/ambient/model/ambient.types';
import { PageAudioAmbient } from '@/widgets/ambient/ui/PageAudioAmbient';

interface GlobalAmbientLayerProps {
  profile: AmbientProfile;
  accentRgb: [number, number, number];
  softRgb: [number, number, number];
}

export const GlobalAmbientLayer = ({ profile, accentRgb, softRgb }: GlobalAmbientLayerProps) => {
  const playerStatus = useAppSelector(selectPlayerStatus);
  const trackAmbient = useAppSelector(selectAmbientTrack);

  const resolvedAmbient = useMemo(() => {
    if (profile === 'audioReactive' && trackAmbient) {
      return {
        accentRgb: trackAmbient.accentRgb,
        softRgb: trackAmbient.softRgb,
        isPlaying: trackAmbient.isPlaying,
      };
    }

    return {
      accentRgb,
      softRgb,
      isPlaying: playerStatus === 'playing',
    };
  }, [accentRgb, playerStatus, profile, softRgb, trackAmbient]);

  return (
    <div className={cn('global-ambient-layer', `global-ambient-layer--${profile}`)} aria-hidden='true'>
      <PageAudioAmbient
        className='global-ambient-layer__renderer'
        isPlaying={resolvedAmbient.isPlaying}
        accentRgb={resolvedAmbient.accentRgb}
        softRgb={resolvedAmbient.softRgb}
      />
    </div>
  );
};
