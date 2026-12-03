/** إحساس اللعب: اهتزاز خفيف فقط (Vibration مدمج في RN). الصوت مؤجل. */
import { Vibration } from 'react-native';

export const feel = {
  /** دخلت غنمة الحظيرة: نقرة قصيرة. */
  sheepPenned() {
    Vibration.vibrate(12);
  },
  /** نهاية الجولة. */
  roundEnd() {
    Vibration.vibrate([0, 20, 40, 20]);
  },
};
