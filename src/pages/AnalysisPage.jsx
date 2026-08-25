import { useState } from 'react';
import Header from '../components/Header';
import './AnalysisPage.css';

const categories = [
  { name: 'Еда', color: '#C8B5FF', amount: 21990 },
  { name: 'Транспорт', color: '#FFB84D', amount: 11046 },
  { name: 'Жильё', color: '#97E7FF', amount: 0 },
  { name: 'Развлечения', color: '#9F9FFF', amount: 13050 },
  { name: 'Образование', color: '#A5FF8F', amount: 600 },
  { name: 'Другое', color: '#FFB8B8', amount: 19106 },
];

function AnalysisPage() {
  const [selectedDate, setSelectedDate] = useState(10);
  const [selectedMonth, setSelectedMonth] = useState('Июль 2024');

  const daysInMonth = 31;
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const totalAmount = categories.reduce((sum, cat) => sum + cat.amount, 0);

  return (
    <div className="analysis-page">
      <Header />
      <div className="analysis-container">
        <h1 className="analysis-title">Анализ расходов</h1>
        <div className="analysis-content">
          {/* Календарь */}
          <div className="calendar-card">
            <h2 className="calendar-title">Период</h2>
            <div className="calendar-header">
              <span>пн</span>
              <span>вт</span>
              <span>ср</span>
              <span>чт</span>
              <span>пт</span>
              <span>сб</span>
              <span>вс</span>
            </div>
            
            <div className="calendar-month">
              <h3 className="month-name">Июль 2024</h3>
              <div className="calendar-grid">
                {days.map((day) => (
                  <button
                    key={day}
                    className={`calendar-day ${selectedDate === day ? 'calendar-day--active' : ''}`}
                    onClick={() => setSelectedDate(day)}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            <div className="calendar-month">
              <h3 className="month-name">Август 2024</h3>
              <div className="calendar-grid">
                {Array.from({ length: 25 }, (_, i) => i + 1).map((day) => (
                  <button
                    key={day}
                    className={`calendar-day ${selectedDate === day && selectedMonth === 'Август 2024' ? 'calendar-day--active' : ''}`}
                    onClick={() => {
                      setSelectedDate(day);
                      setSelectedMonth('Август 2024');
                    }}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Диаграмма */}
          <div className="chart-card">
            <div className="chart-header">
              <h2 className="chart-total">{totalAmount.toLocaleString()} ₽</h2>
              <p className="chart-period">Расходы за 10 июля 2024</p>
            </div>
            <div className="chart-container">
              {categories.map((category) => (
                <div key={category.name} className="chart-bar-wrapper">
                  <div 
                    className="chart-bar"
                    style={{ 
                      backgroundColor: category.color,
                      height: category.amount > 0 ? `${Math.max((category.amount / 25000) * 300, 10)}px` : '10px'
                    }}
                  />
                  <div className="chart-label">
                    <span className="chart-amount">{category.amount.toLocaleString()} ₽</span>
                    <span className="chart-category">{category.name}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnalysisPage;