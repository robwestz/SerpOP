kotlinpackage com.example.seoanalyst

import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import okhttp3.*
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.File
import java.io.IOException
import java.util.concurrent.TimeUnit

data class Recommendation(
    val type: String,
    val severity: String,
    val targetUrl: String,
    val action: String,
    val reason: String,
    val etaWeeks: Int?
)

class SeoAnalystHttpClient {
    private val client = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .build()
        
    private val gson = Gson()
    
    fun uploadBacklinks(
        apiUrl: String,
        source: String,
        customerId: String,
        filePath: String,
        onSuccess: (String) -> Unit,
        onError: (String) -> Unit
    ) {
        val file = File(filePath)
        if (!file.exists()) {
            onError("File not found: $filePath")
            return
        }
        
        val requestBody = MultipartBody.Builder()
            .setType(MultipartBody.FORM)
            .addFormDataPart("customer_id", customerId)
            .addFormDataPart(
                "file",
                file.name,
                file.asRequestBody("text/csv".toMediaType())
            )
            .build()
            
        val request = Request.Builder()
            .url("$apiUrl/upload/$source/backlinks")
            .post(requestBody)
            .build()
            
        client.newCall(request).enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {
                onError(e.message ?: "Unknown error")
            }
            
            override fun onResponse(call: Call, response: Response) {
                response.use {
                    if (response.isSuccessful) {
                        onSuccess(response.body?.string() ?: "Success")
                    } else {
                        onError("HTTP ${response.code}: ${response.message}")
                    }
                }
            }
        })
    }
    
    fun fetchReport(
        apiUrl: String,
        reportType: String,
        onSuccess: (Map<String, Any>) -> Unit,
        onError: (String) -> Unit
    ) {
        val request = Request.Builder()
            .url("$apiUrl/report/$reportType")
            .get()
            .build()
            
        client.newCall(request).enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {
                onError(e.message ?: "Unknown error")
            }
            
            override fun onResponse(call: Call, response: Response) {
                response.use {
                    if (response.isSuccessful) {
                        try {
                            val body = response.body?.string() ?: "{}"
                            val type = object : TypeToken<Map<String, Any>>() {}.type
                            val report: Map<String, Any> = gson.fromJson(body, type)
                            onSuccess(report)
                        } catch (e: Exception) {
                            onError("Failed to parse response: ${e.message}")
                        }
                    } else {
                        onError("HTTP ${response.code}: ${response.message}")
                    }
                }
            }
        })
    }
    
    fun runRecommendations(
        apiUrl: String,
        onSuccess: (List<Recommendation>) -> Unit,
        onError: (String) -> Unit
    ) {
        val request = Request.Builder()
            .url("$apiUrl/algos/recommendations/run")
            .post("{}".toRequestBody("application/json".toMediaType()))
            .build()
            
        client.newCall(request).enqueue(object : Callback {
            override fun onFailure(call: Call, e: IOException) {
                onError(e.message ?: "Unknown error")
            }
            
            override fun onResponse(call: Call, response: Response) {
                response.use {
                    if (response.isSuccessful) {
                        try {
                            val body = response.body?.string() ?: "[]"
                            val type = object : TypeToken<List<Recommendation>>() {}.type
                            val recommendations: List<Recommendation> = gson.fromJson(body, type)
                            onSuccess(recommendations)
                        } catch (e: Exception) {
                            onError("Failed to parse recommendations: ${e.message}")
                        }
                    } else {
                        onError("HTTP ${response.code}: ${response.message}")
                    }
                }
            }
        })
    }
}
