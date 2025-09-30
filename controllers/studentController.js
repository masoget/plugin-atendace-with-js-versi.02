const { v4: uuidv4 } = require('uuid');
const { Op } = require('sequelize');
const Student = require('../models/Student');
const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const SVGtoPDF = require('svg-to-pdfkit');
const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');

// Get all students
exports.getAllStudents = async (req, res) => {
  try {
    const students = await Student.findAll({
      order: [['full_name', 'ASC']]
    });
    
    res.json({ students });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get student by ID
exports.getStudentById = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findByPk(id);
    
    if (!student) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }
    
    res.json({ student });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Create student
exports.createStudent = async (req, res) => {
  try {
    const { nis, full_name, class_name, parent_phone } = req.body;
    
    // Generate unique ID
    const unique_id = uuidv4();
    
    // Check if NIS already exists
    const existingStudent = await Student.findOne({ where: { nis } });
    if (existingStudent) {
      return res.status(400).json({ message: 'NIS sudah digunakan' });
    }
    
    // Create student
    const student = await Student.create({
      unique_id,
      nis,
      full_name,
      class_name,
      parent_phone
    });
    
    res.status(201).json({
      message: 'Siswa berhasil ditambahkan',
      student
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update student
exports.updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const { nis, full_name, class_name, parent_phone } = req.body;
    
    const student = await Student.findByPk(id);
    if (!student) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }
    
    // Check if NIS already exists (excluding current student)
    const existingStudent = await Student.findOne({
      where: {
        nis,
        id: { [Op.ne]: id }
      }
    });
    if (existingStudent) {
      return res.status(400).json({ message: 'NIS sudah digunakan' });
    }
    
    // Update student
    student.nis = nis;
    student.full_name = full_name;
    student.class_name = class_name;
    student.parent_phone = parent_phone;
    await student.save();
    
    res.json({
      message: 'Data siswa berhasil diperbarui',
      student
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete student
exports.deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    
    const student = await Student.findByPk(id);
    if (!student) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }
    
    await student.destroy();
    
    res.json({ message: 'Siswa berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Generate QR Code for student
exports.generateQRCode = async (req, res) => {
  try {
    const { id } = req.params;
    
    const student = await Student.findByPk(id);
    if (!student) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }
    
    // Generate QR code
    const qrCode = await QRCode.toDataURL(student.unique_id);
    
    res.json({
      message: 'QR Code berhasil dibuat',
      qrCode,
      student: {
        id: student.id,
        nis: student.nis,
        full_name: student.full_name,
        class_name: student.class_name,
        parent_phone: student.parent_phone,
        unique_id: student.unique_id
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Import students from Excel file
exports.importStudentsFromExcel = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: 'File Excel tidak ditemukan',
        success: false
      });
    }

    const filePath = req.file.path;
    
    // Read the Excel file
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet);

    // Validate required columns
    const requiredColumns = ['nis', 'full_name', 'class_name'];
    const missingColumns = requiredColumns.filter(col => !data[0] || !(col in data[0]));
    
    if (missingColumns.length > 0) {
      // Clean up file
      fs.unlinkSync(filePath);
      return res.status(400).json({
        message: `Kolom berikut wajib ada di file Excel: ${missingColumns.join(', ')}`,
        success: false
      });
    }

    let successCount = 0;
    let errorCount = 0;
    const errors = [];

    // Process each row
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      
      try {
        // Validate required fields
        if (!row.nis || !row.full_name || !row.class_name) {
          errors.push(`Baris ${i + 2}: Data tidak lengkap. Kolom 'nis', 'full_name', dan 'class_name' wajib diisi.`);
          errorCount++;
          continue;
        }

        // Check if NIS already exists
        const existingStudent = await Student.findOne({ where: { nis: row.nis.toString() } });
        if (existingStudent) {
          errors.push(`Baris ${i + 2}: NIS ${row.nis} sudah terdaftar untuk siswa ${existingStudent.full_name}`);
          errorCount++;
          continue;
        }

        // Create student
        await Student.create({
          unique_id: uuidv4(),
          nis: row.nis.toString(),
          full_name: row.full_name,
          class_name: row.class_name,
          parent_phone: row.parent_phone || null
        });
        
        successCount++;
      } catch (error) {
        errors.push(`Baris ${i + 2}: Error saat menyimpan data - ${error.message}`);
        errorCount++;
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    res.json({
      message: `Import selesai. ${successCount} data berhasil ditambahkan, ${errorCount} data gagal.`,
      success: true,
      summary: {
        success: successCount,
        errors: errorCount,
        details: errors
      }
    });

  } catch (error) {
    // Clean up file if exists
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Error deleting uploaded file:', unlinkError);
      }
    }
    
    res.status(500).json({
      message: 'Server error saat import file Excel',
      error: error.message,
      success: false
    });
  }
};

// Generate Excel template for student import
exports.downloadTemplate = (req, res) => {
  try {
    // Create a workbook
    const workbook = xlsx.utils.book_new();
    
    // Sample data for the template
    const templateData = [
      { nis: 'S001', full_name: 'Ahmad Rifai', class_name: 'X-A', parent_phone: '6281234567890' },
      { nis: 'S002', full_name: 'Budi Santoso', class_name: 'X-A', parent_phone: '6281234567891' },
      { nis: 'S003', full_name: 'Citra Dewi', class_name: 'X-B', parent_phone: '6281234567892' }
    ];
    
    // Create worksheet
    const worksheet = xlsx.utils.json_to_sheet(templateData);
    
    // Set column widths
    const colWidths = [
      { wch: 15 }, // nis
      { wch: 25 }, // full_name  
      { wch: 15 }, // class_name
      { wch: 20 }  // parent_phone
    ];
    worksheet['!cols'] = colWidths;
    
    // Add worksheet to workbook
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Template Import');
    
    // Generate filename with timestamp
    const filename = `template_import_siswa_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.xlsx`;
    const filePath = path.join(__dirname, '../tmp', filename);
    
    // Ensure tmp directory exists
    const tmpDir = path.join(__dirname, '../tmp');
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    
    // Write file to disk
    xlsx.writeFile(workbook, filePath);
    
    // Send file to client
    res.download(filePath, filename, (err) => {
      if (err) {
        console.error('Error sending file:', err);
        // Delete file if there's an error
        try {
          fs.unlinkSync(filePath);
        } catch (deleteErr) {
          console.error('Error deleting temporary file:', deleteErr);
        }
        return;
      }
      
      // Delete file after download
      setTimeout(() => {
        try {
          fs.unlinkSync(filePath);
        } catch (deleteErr) {
          console.error('Error deleting temporary file:', deleteErr);
        }
      }, 1000); // Delete after 1 second to ensure download completion
    });
  } catch (error) {
    console.error('Error in downloadTemplate:', error);
    res.status(500).json({
      message: 'Server error saat membuat template',
      error: error.message
    });
  }
};

// Generate attendance cards PDF for all students
exports.generateAttendanceCards = async (req, res) => {
  try {
    // Get all students
    const students = await Student.findAll({
      order: [['class_name', 'ASC'], ['full_name', 'ASC']]
    });

    if (students.length === 0) {
      return res.status(404).json({
        message: 'Tidak ada data siswa untuk dicetak'
      });
    }

    // Create PDF document
    const doc = new PDFDocument({
      size: 'A4',
      margin: 30
    });

    // Set response headers for PDF download
    res.setHeader('Content-disposition', 'attachment; filename=Kartu_Absensi_Siswa.pdf');
    res.setHeader('Content-type', 'application/pdf');

    // Pipe PDF to response
    doc.pipe(res);

    // Set up constants for card dimensions
    const cardWidth = 300;
    const cardHeight = 180;
    const margin = 10;
    const cols = 2; // Number of cards per row
    const rows = 4; // Number of cards per column on a page
    const horizontalSpacing = (doc.page.width - (cols * cardWidth)) / (cols + 1);
    const verticalSpacing = (doc.page.height - (rows * cardHeight)) / (rows + 1);

    let cardCount = 0;
    let currentPage = 1;

    // Add title to first page
    doc.fontSize(20).text('Kartu Absensi Siswa', doc.page.width / 2, 30, { align: 'center' });
    doc.fontSize(12).text(`Jumlah siswa: ${students.length}`, doc.page.width / 2, 60, { align: 'center' });
    doc.moveDown(4);

    for (const student of students) {
      // Calculate position for current card
      const col = cardCount % cols;
      const row = Math.floor((cardCount % (cols * rows)) / cols);
      
      // Add new page if needed
      if (row === 0 && col === 0 && cardCount > 0) {
        doc.addPage();
        currentPage++;
      }
      
      // Calculate actual position
      const x = horizontalSpacing + col * (cardWidth + horizontalSpacing);
      const y = 100 + verticalSpacing + row * (cardHeight + verticalSpacing);

      // Draw card border
      doc.rect(x, y, cardWidth, cardHeight)
         .lineWidth(1)
         .stroke('#cccccc');

      // Card content
      doc.fontSize(12);
      doc.text('KARTU ABSENSI', x + margin, y + margin);
      
      // Student information
      doc.fontSize(10);
      doc.text(`NIS: ${student.nis}`, x + margin, y + margin + 20);
      doc.text(`Nama: ${student.full_name}`, x + margin, y + margin + 35);
      doc.text(`Kelas: ${student.class_name}`, x + margin, y + margin + 50);
      
      // Generate QR code SVG for this student
      const qrCodeSVG = await QRCode.toString(student.unique_id, { type: 'svg' });
      
      // Draw QR code
      SVGtoPDF(doc, qrCodeSVG, x + 160, y + 30, { 
        width: 100, 
        height: 100 
      });

      cardCount++;
    }

    // Finalize PDF
    doc.end();
    
  } catch (error) {
    console.error('Error generating attendance cards:', error);
    res.status(500).json({
      message: 'Server error saat membuat kartu absensi',
      error: error.message
    });
  }
};