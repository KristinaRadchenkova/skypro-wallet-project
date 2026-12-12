import DatePicker from './DatePicker';
import { CATEGORIES } from '../data/expenses';

const PRESETS = [
  { id: 'month', label: 'Месяц' },
  { id: 'quarter', label: '3 месяца' },
  { id: 'year', label: 'Год' },
  { id: 'all', label: 'Всё время' },
];

// Панель фильтров: диапазон дат с пресетами и выбор категорий.
function AnalysisFilters({
  range,
  onFromChange,
  onToChange,
  isPresetActive,
  onPreset,
  categories,
  onToggleCategory,
  onResetCategories,
}) {
  return (
    <div className="analysis-filters">
      <div className="filter-group">
        <span className="filter-label">Диапазон дат</span>
        <div className="filter-dates">
          <div className="filter-date">
            <span className="filter-date-label">с</span>
            <DatePicker value={range.from} onChange={onFromChange} />
          </div>
          <div className="filter-date">
            <span className="filter-date-label">по</span>
            <DatePicker value={range.to} onChange={onToChange} />
          </div>
        </div>
        <div className="filter-presets">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={isPresetActive(preset.id) ? 'is-active' : ''}
              onClick={() => onPreset(preset.id)}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <span className="filter-label">Категории</span>
        <div className="filter-chips">
          <button
            type="button"
            className={`filter-chip ${categories.length === 0 ? 'filter-chip--active' : ''}`}
            onClick={onResetCategories}
          >
            Все
          </button>
          {CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              className={`filter-chip ${
                categories.includes(category.id) ? 'filter-chip--active' : ''
              }`}
              onClick={() => onToggleCategory(category.id)}
              aria-pressed={categories.includes(category.id)}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AnalysisFilters;
