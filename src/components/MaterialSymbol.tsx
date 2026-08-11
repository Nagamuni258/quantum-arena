import React from 'react';

interface MaterialSymbolProps {
  icon: string;
  fill?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
}

export const MaterialSymbol: React.FC<MaterialSymbolProps> = ({ 
  icon, 
  fill = false, 
  className = '', 
  style,
  onClick
}) => {
  return (
    <span 
      onClick={onClick}
      className={`material-symbols-outlined select-none ${className}`} 
      style={{ 
        fontVariationSettings: fill ? "'FILL' 1" : "'FILL' 0",
        ...style 
      }}
    >
      {icon}
    </span>
  );
};
