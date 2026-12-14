import './CategoryIcon.css';

function CategoryIcon({ id, size = 14 }) {
  return (
    <span
      className={`category-icon category-icon--${id}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}

export default CategoryIcon;
