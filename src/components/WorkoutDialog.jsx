// the workout form in a dialog, opens the workout after saving
import { useNavigate } from "react-router-dom";
import { Modal } from "./ui";
import WorkoutForm, { MODES } from "./WorkoutForm";

export default function WorkoutDialog({ mode, workout, template, day, onClose, onSaved }) {
  const navigate = useNavigate();
  return (
    <Modal title={MODES[mode].title} onClose={onClose} full>
      <WorkoutForm
        mode={mode}
        workout={workout}
        template={template}
        day={day}
        onCancel={onClose}
        onSaved={(saved) => {
          onClose();
          if (onSaved) onSaved(saved);
          else navigate(`/workouts/${saved.id}`);
        }}
      />
    </Modal>
  );
}
