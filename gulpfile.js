const { watch, series } = require('gulp');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const glob = require('glob');

// Пути
const SRC_DIR = 'src';
const DEST_DIR = 'img';

/**
 * Оптимизирует один файл с сохранением формата
 */
async function optimizeFile(filePath) {
  try {
    const ext = path.extname(filePath).toLowerCase();
    const relativePath = path.relative(SRC_DIR, filePath);
    
    console.log(`📄 Обрабатываю: ${relativePath}`);

    // Пропускаем уже оптимизированные форматы
    if (['.webp', '.avif'].includes(ext)) {
      console.log(`⏭️  Пропускаю (не jpg/png): ${relativePath}`);
      return;
    }

    const data = fs.readFileSync(filePath);
    let optimized;

    if (ext === '.jpg' || ext === '.jpeg') {
      // Оптимизация JPEG
      optimized = await sharp(data)
        .jpeg({
          quality: 80,           // Баланс качества и размера (60-85 оптимально)
          mozjpeg: true,         // Использовать mozjpeg (лучшее сжатие)
          progressive: true,     // Прогрессивная загрузка
          optimizeCoding: true   // Оптимизация таблиц Хаффмана
        })
        .toBuffer();
      
      console.log(`✅ JPEG оптимизирован: ${relativePath}`);
      
    } else if (ext === '.png') {
      // Оптимизация PNG с сохранением прозрачности
      optimized = await sharp(data)
        .png({
          compressionLevel: 9,   // Максимальное сжатие (0-9)
          adaptiveFiltering: true, // Адаптивная фильтрация
          palette: false         // false = сохранять полный альфа-канал
        })
        .toBuffer();
      
      console.log(`✅ PNG оптимизирован (прозрачность сохранена): ${relativePath}`);
      
    } else {
      console.log(`⚠️  Неизвестный формат: ${relativePath}`);
      return;
    }

    // Формируем путь выхода (сохраняем структуру папок)
    const outDir = path.join(DEST_DIR, path.dirname(relativePath));
    const outPath = path.join(outDir, path.basename(filePath));

    // Создаём папку если нет
    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
      console.log(`📁 Создал папку: ${outDir}`);
    }

    fs.writeFileSync(outPath, optimized);
    
    // Показываем размер до/после
    const originalSize = (data.length / 1024).toFixed(1);
    const optimizedSize = (optimized.length / 1024).toFixed(1);
    const savings = ((1 - optimized.length / data.length) * 100).toFixed(1);
    
    console.log(`📊 ${originalSize}KB → ${optimizedSize}KB (−${savings}%)\n`);
    
  } catch (err) {
    console.error(`❌ Ошибка при обработке ${filePath}:`, err.message);
  }
}

/**
 * Основная задача: оптимизировать все jpg/png в src/
 */
async function optimize() {
  console.log(`\n🔍 Ищу файлы в ${SRC_DIR}/**/*.{jpg,jpeg,png}...`);
  
  const files = glob.sync(`${SRC_DIR}/**/*.{jpg,jpeg,png}`, {
    nodir: true,
    absolute: false
  });

  console.log(`📊 Найдено файлов: ${files.length}\n`);

  if (files.length === 0) {
    console.log('⚠️  Файлы для оптимизации не найдены');
    return;
  }

  for (const file of files) {
    await optimizeFile(file);
  }
  
  console.log('🎉 Все файлы оптимизированы!\n');
}

/**
 * Задача слежения за изменениями
 */
function watchFiles() {
  console.log('👁️  Слежу за изменениями в src/...\n');
  watch(`${SRC_DIR}/**/*.{jpg,jpeg,png}`, { ignoreInitial: false }, optimize);
}

exports.optimize = optimize;
exports.watch = watchFiles;
exports.default = series(optimize, watchFiles);