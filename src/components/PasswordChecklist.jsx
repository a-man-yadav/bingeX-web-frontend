import { PASSWORD_RULES } from '../utils/passwordRules';

const PasswordChecklist = ({ password }) => {
  if (!password) return null;

  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] pt-1">
      {PASSWORD_RULES.map((rule) => {
        const passed = rule.test(password);
        return (
          <li
            key={rule.id}
            className={`flex items-center gap-1 transition-colors ${
              passed ? 'text-emerald-400' : 'text-dark-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
              {passed ? 'check_circle' : 'radio_button_unchecked'}
            </span>
            <span>{rule.label}</span>
          </li>
        );
      })}
    </ul>
  );
};

export default PasswordChecklist;
