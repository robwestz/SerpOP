kotlinpackage com.example.seoanalyst

import com.intellij.openapi.components.PersistentStateComponent
import com.intellij.openapi.components.ServiceManager
import com.intellij.openapi.components.State
import com.intellij.openapi.components.Storage

@State(
    name = "SeoAnalystSettings",
    storages = [Storage("seo-analyst.xml")]
)
class SeoAnalystSettings : PersistentStateComponent<SeoAnalystSettings.State> {
    
    data class State(
        var apiUrl: String = "http://localhost:8000"
    )
    
    private var myState = State()
    
    override fun getState(): State {
        return myState
    }
    
    override fun loadState(state: State) {
        myState = state
    }
    
    fun getApiUrl(): String {
        return myState.apiUrl
    }
    
    fun setApiUrl(url: String) {
        myState.apiUrl = url
    }
    
    companion object {
        fun getInstance(): SeoAnalystSettings {
            return ServiceManager.getService(SeoAnalystSettings::class.java)
        }
    }
}
