import { region } from '../../shared';

export function generateTaskName(scheduledTaskName: string) {
  return `locations/${region}/functions/${scheduledTaskName}`;
}
