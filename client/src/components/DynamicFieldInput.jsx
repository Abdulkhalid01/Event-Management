export function DynamicFieldInput({ field, value, onChange, error, disabled = false }) {
  const inputId = `field_${field.id}`;

  const renderControl = () => {
    switch (field.type) {
      case 'long_text':
        return (
          <textarea
            id={inputId}
            rows={3}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder || ''}
            disabled={disabled}
            className="input-base"
          />
        );

      case 'dropdown':
        return (
          <select
            id={inputId}
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className="input-base"
          >
            <option value="">{field.placeholder || 'Select an option'}</option>
            {(field.options || []).map((opt, idx) => (
              <option key={idx} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        );

      case 'radio':
        return (
          <div className="space-y-2 pt-1">
            {(field.options || []).map((opt, idx) => (
              <label key={idx} className="flex cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="radio"
                  name={inputId}
                  value={opt}
                  checked={value === opt}
                  onChange={() => onChange(opt)}
                  disabled={disabled}
                  className="h-4 w-4 border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        if (field.options && field.options.length > 0) {
          const selected = Array.isArray(value) ? value : [];
          return (
            <div className="space-y-2 pt-1">
              {field.options.map((opt, idx) => (
                <label key={idx} className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={selected.includes(opt)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        onChange([...selected, opt]);
                      } else {
                        onChange(selected.filter((item) => item !== opt));
                      }
                    }}
                    disabled={disabled}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          );
        }
        return (
          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm">
            <input
              id={inputId}
              type="checkbox"
              checked={Boolean(value)}
              onChange={(e) => onChange(e.target.checked)}
              disabled={disabled}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>{field.placeholder || 'Yes, I confirm'}</span>
          </label>
        );

      default: {
        const htmlType =
          field.type === 'email'
            ? 'email'
            : field.type === 'phone'
            ? 'tel'
            : field.type === 'number'
            ? 'number'
            : field.type === 'date'
            ? 'date'
            : 'text';
        return (
          <input
            id={inputId}
            type={htmlType}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder || ''}
            disabled={disabled}
            className="input-base"
          />
        );
      }
    }
  };

  return (
    <div>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-slate-700">
        {field.label}
        {field.required && <span className="ml-1 text-rose-500">*</span>}
      </label>
      {renderControl()}
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
