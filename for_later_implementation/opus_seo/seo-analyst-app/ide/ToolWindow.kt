kotlinpackage com.example.seoanalyst

import com.intellij.openapi.project.Project
import com.intellij.openapi.wm.ToolWindow
import com.intellij.openapi.wm.ToolWindowFactory
import com.intellij.ui.content.ContentFactory
import javax.swing.*
import java.awt.BorderLayout
import java.awt.GridBagConstraints
import java.awt.GridBagLayout
import java.awt.Insets

class SeoAnalystToolWindowFactory : ToolWindowFactory {
    override fun createToolWindowContent(project: Project, toolWindow: ToolWindow) {
        val toolWindowContent = SeoAnalystToolWindow(project)
        val content = ContentFactory.SERVICE.getInstance().createContent(
            toolWindowContent.content, "", false
        )
        toolWindow.contentManager.addContent(content)
    }
}

class SeoAnalystToolWindow(private val project: Project) {
    val content: JPanel = JPanel(BorderLayout())
    private val httpClient = SeoAnalystHttpClient()
    private val settings = SeoAnalystSettings.getInstance()
    
    init {
        createUI()
    }
    
    private fun createUI() {
        // Create tabbed pane
        val tabbedPane = JTabbedPane()
        
        // Add tabs
        tabbedPane.addTab("Ingest", createIngestPanel())
        tabbedPane.addTab("Reports", createReportsPanel())
        tabbedPane.addTab("Recommendations", createRecommendationsPanel())
        
        content.add(tabbedPane, BorderLayout.CENTER)
    }
    
    private fun createIngestPanel(): JPanel {
        val panel = JPanel(GridBagLayout())
        val gbc = GridBagConstraints()
        gbc.fill = GridBagConstraints.HORIZONTAL
        gbc.insets = Insets(5, 5, 5, 5)
        
        // Customer ID field
        gbc.gridx = 0
        gbc.gridy = 0
        panel.add(JLabel("Customer ID:"), gbc)
        
        val customerField = JTextField(20)
        gbc.gridx = 1
        gbc.gridy = 0
        gbc.weightx = 1.0
        panel.add(customerField, gbc)
        
        // Data source dropdown
        gbc.gridx = 0
        gbc.gridy = 1
        gbc.weightx = 0.0
        panel.add(JLabel("Data Source:"), gbc)
        
        val sourceCombo = JComboBox(arrayOf("Ahrefs", "Semrush"))
        gbc.gridx = 1
        gbc.gridy = 1
        panel.add(sourceCombo, gbc)
        
        // File chooser button
        val fileLabel = JLabel("No file selected")
        var selectedFile: String? = null
        
        val chooseFileBtn = JButton("Choose CSV File")
        chooseFileBtn.addActionListener {
            val fileChooser = JFileChooser()
            fileChooser.fileFilter = javax.swing.filechooser.FileNameExtensionFilter(
                "CSV Files", "csv"
            )
            
            val result = fileChooser.showOpenDialog(content)
            if (result == JFileChooser.APPROVE_OPTION) {
                selectedFile = fileChooser.selectedFile.absolutePath
                fileLabel.text = fileChooser.selectedFile.name
            }
        }
        
        gbc.gridx = 0
        gbc.gridy = 2
        panel.add(chooseFileBtn, gbc)
        
        gbc.gridx = 1
        gbc.gridy = 2
        panel.add(fileLabel, gbc)
        
        // Upload button
        val uploadBtn = JButton("Upload")
        uploadBtn.addActionListener {
            selectedFile?.let { file ->
                val customerId = customerField.text
                val source = sourceCombo.selectedItem.toString().lowercase()
                
                if (customerId.isNotBlank()) {
                    SwingUtilities.invokeLater {
                        uploadBtn.isEnabled = false
                        uploadBtn.text = "Uploading..."
                        
                        httpClient.uploadBacklinks(
                            settings.getApiUrl(),
                            source,
                            customerId,
                            file,
                            onSuccess = { response ->
                                SwingUtilities.invokeLater {
                                    JOptionPane.showMessageDialog(
                                        content,
                                        "Upload successful!\n$response",
                                        "Success",
                                        JOptionPane.INFORMATION_MESSAGE
                                    )
                                    uploadBtn.isEnabled = true
                                    uploadBtn.text = "Upload"
                                }
                            },
                            onError = { error ->
                                SwingUtilities.invokeLater {
                                    JOptionPane.showMessageDialog(
                                        content,
                                        "Upload failed: $error",
                                        "Error",
                                        JOptionPane.ERROR_MESSAGE
                                    )
                                    uploadBtn.isEnabled = true
                                    uploadBtn.text = "Upload"
                                }
                            }
                        )
                    }
                } else {
                    JOptionPane.showMessageDialog(
                        content,
                        "Please enter a Customer ID",
                        "Missing Information",
                        JOptionPane.WARNING_MESSAGE
                    )
                }
            } ?: JOptionPane.showMessageDialog(
                content,
                "Please select a file",
                "No File Selected",
                JOptionPane.WARNING_MESSAGE
            )
        }
        
        gbc.gridx = 0
        gbc.gridy = 3
        gbc.gridwidth = 2
        panel.add(uploadBtn, gbc)
        
        // Add padding panel
        gbc.gridy = 4
        gbc.weighty = 1.0
        panel.add(JPanel(), gbc)
        
        return panel
    }
    
    private fun createReportsPanel(): JPanel {
        val panel = JPanel(BorderLayout())
        
        // Create report display area
        val reportArea = JTextArea()
        reportArea.isEditable = false
        reportArea.font = reportArea.font.deriveFont(12f)
        
        val scrollPane = JScrollPane(reportArea)
        panel.add(scrollPane, BorderLayout.CENTER)
        
        // Create button panel
        val buttonPanel = JPanel()
        val fetchReportBtn = JButton("Fetch Priority Coverage Report")
        
        fetchReportBtn.addActionListener {
            fetchReportBtn.isEnabled = false
            httpClient.fetchReport(
                settings.getApiUrl(),
                "priority-coverage",
                onSuccess = { report ->
                    SwingUtilities.invokeLater {
                        reportArea.text = formatReport(report)
                        fetchReportBtn.isEnabled = true
                    }
                },
                onError = { error ->
                    SwingUtilities.invokeLater {
                        reportArea.text = "Error fetching report: $error"
                        fetchReportBtn.isEnabled = true
                    }
                }
            )
        }
        
        buttonPanel.add(fetchReportBtn)
        panel.add(buttonPanel, BorderLayout.NORTH)
        
        return panel
    }
    
    private fun createRecommendationsPanel(): JPanel {
        val panel = JPanel(BorderLayout())
        
        // Create table for recommendations
        val columnNames = arrayOf("Type", "Severity", "URL", "Action", "ETA (weeks)")
        val tableModel = javax.swing.table.DefaultTableModel(columnNames, 0)
        val table = JTable(tableModel)
        
        table.autoResizeMode = JTable.AUTO_RESIZE_ALL_COLUMNS
        table.setDefaultEditor(Object::class.java, null) // Make non-editable
        
        val scrollPane = JScrollPane(table)
        panel.add(scrollPane, BorderLayout.CENTER)
        
        // Button panel
        val buttonPanel = JPanel()
        
        val runRecommendationsBtn = JButton("Run Recommendations")
        runRecommendationsBtn.addActionListener {
            runRecommendationsBtn.isEnabled = false
            runRecommendationsBtn.text = "Running..."
            
            httpClient.runRecommendations(
                settings.getApiUrl(),
                onSuccess = { recommendations ->
                    SwingUtilities.invokeLater {
                        // Clear existing rows
                        tableModel.rowCount = 0
                        
                        // Add recommendation rows
                        recommendations.forEach { rec ->
                            val row = arrayOf(
                                rec.type,
                                rec.severity,
                                rec.targetUrl,
                                rec.action,
                                rec.etaWeeks?.toString() ?: "N/A"
                            )
                            tableModel.addRow(row)
                        }
                        
                        runRecommendationsBtn.isEnabled = true
                        runRecommendationsBtn.text = "Run Recommendations"
                    }
                },
                onError = { error ->
                    SwingUtilities.invokeLater {
                        JOptionPane.showMessageDialog(
                            content,
                            "Failed to run recommendations: $error",
                            "Error",
                            JOptionPane.ERROR_MESSAGE
                        )
                        runRecommendationsBtn.isEnabled = true
                        runRecommendationsBtn.text = "Run Recommendations"
                    }
                }
            )
        }
        
        val openExportBtn = JButton("Open Export")
        openExportBtn.addActionListener {
            // Open the outputs directory
            val desktop = java.awt.Desktop.getDesktop()
            val outputsDir = java.io.File("outputs")
            if (outputsDir.exists() && desktop.isSupported(java.awt.Desktop.Action.OPEN)) {
                desktop.open(outputsDir)
            } else {
                JOptionPane.showMessageDialog(
                    content,
                    "Outputs directory not found",
                    "Directory Not Found",
                    JOptionPane.WARNING_MESSAGE
                )
            }
        }
        
        buttonPanel.add(runRecommendationsBtn)
        buttonPanel.add(openExportBtn)
        
        panel.add(buttonPanel, BorderLayout.NORTH)
        
        return panel
    }
    
    private fun formatReport(report: Map<String, Any>): String {
        val sb = StringBuilder()
        sb.append("Priority Coverage Report\n")
        sb.append("=" .repeat(50)).append("\n\n")
        
        report.forEach { (key, value) ->
            sb.append("$key: $value\n")
        }
        
        return sb.toString()
    }
}
