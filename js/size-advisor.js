/**
 * Size Advisor Logic module
 * Recommends sizes based on body measurements
 */

export function recommendSize(height_cm, weight_kg) {
    // Simple mock logic for clothing size recommendations
    // Usually this is based on a specific brand's sizing chart
    
    // Convert to numbers
    const h = parseFloat(height_cm);
    const w = parseFloat(weight_kg);

    // Basic BMI-esque check mapped to sizes
    // This is purely heuristic for demonstration
    const bmi_proxy = w / (h / 100); // not actual BMI, just a ratio proxy
    
    let size = 'M';
    
    if (bmi_proxy < 45 && h < 165) {
        size = 'XS';
    } else if (bmi_proxy < 55 && h < 170) {
        size = 'S';
    } else if (bmi_proxy >= 55 && bmi_proxy < 70 && h >= 160 && h < 180) {
        size = 'M';
    } else if (bmi_proxy >= 70 && bmi_proxy < 85 && h >= 170 && h < 190) {
        size = 'L';
    } else if (bmi_proxy >= 85 && bmi_proxy < 100 && h >= 175) {
        size = 'XL';
    } else if (bmi_proxy >= 100) {
        size = 'XXL';
    }
    
    return size;
}
