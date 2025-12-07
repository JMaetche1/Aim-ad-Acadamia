import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Key, Save, Trash2, Check } from 'lucide-react';
import api from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: api.getSettings,
  });

  const [formData, setFormData] = useState({
    openai_key: '',
    anthropic_key: '',
    gemini_key: '',
    serper_key: '',
    default_model: 'gpt-5',
  });

  useEffect(() => {
    if (settings) {
      setFormData({
        openai_key: settings.openai_key || '',
        anthropic_key: settings.anthropic_key || '',
        gemini_key: settings.gemini_key || '',
        serper_key: settings.serper_key || '',
        default_model: settings.default_model || 'gpt-4',
      });
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.updateSettings(data),
    onSuccess: () => {
      toast.success('Settings saved successfully!');
    },
    onError: () => {
      toast.error('Failed to save settings');
    },
  });

  const handleSave = () => {
    updateMutation.mutate(formData);
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-muted-foreground">
          Configure your API keys and preferences
        </p>
      </div>

      <div className="space-y-6">
        {/* API Keys */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              API Keys
            </CardTitle>
            <CardDescription>
              Enter your API keys to enable AI features. Keys are encrypted and stored securely.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ApiKeyInput
              label="OpenAI API Key"
              description="For GPT models"
              placeholder="sk-..."
              value={formData.openai_key}
              isSet={formData.openai_key?.includes('...') || false}
              onChange={(value) => setFormData({ ...formData, openai_key: value })}
              onDelete={() => setFormData({ ...formData, openai_key: '' })}
            />

            <ApiKeyInput
              label="Anthropic API Key"
              description="For Claude models"
              placeholder="sk-ant-..."
              value={formData.anthropic_key}
              isSet={formData.anthropic_key?.includes('...') || false}
              onChange={(value) => setFormData({ ...formData, anthropic_key: value })}
              onDelete={() => setFormData({ ...formData, anthropic_key: '' })}
            />

            <ApiKeyInput
              label="Google Gemini API Key"
              description="For Gemini models"
              placeholder="AI..."
              value={formData.gemini_key}
              isSet={formData.gemini_key?.includes('...') || false}
              onChange={(value) => setFormData({ ...formData, gemini_key: value })}
              onDelete={() => setFormData({ ...formData, gemini_key: '' })}
            />

            <ApiKeyInput
              label="Serper API Key"
              description="For scholarly article search"
              placeholder="..."
              value={formData.serper_key}
              isSet={formData.serper_key?.includes('...') || false}
              onChange={(value) => setFormData({ ...formData, serper_key: value })}
              onDelete={() => setFormData({ ...formData, serper_key: '' })}
            />
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
            <CardDescription>
              Customize your experience
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div>
              <label className="text-sm font-medium mb-2 block">Default AI Model</label>
              <Select
                value={formData.default_model}
                onChange={(e) => setFormData({ ...formData, default_model: e.target.value })}
              >
                <optgroup label="Frontier Models - GPT-5 Series (Dec 2025)">
                  <option value="gpt-5.1">GPT-5.1 (Best for coding & agentic tasks)</option>
                  <option value="gpt-5-pro">GPT-5 Pro (Smarter & more precise)</option>
                  <option value="gpt-5">GPT-5 (Intelligent reasoning)</option>
                  <option value="gpt-5-mini">GPT-5 Mini (Faster & cost-efficient)</option>
                  <option value="gpt-5-nano">GPT-5 Nano (Fastest & most efficient)</option>
                </optgroup>
                <optgroup label="GPT-4.1 (Smartest non-reasoning)">
                  <option value="gpt-4.1">GPT-4.1</option>
                </optgroup>
                <optgroup label="O-Series Reasoning Models">
                  <option value="o3">O3 (Advanced Reasoning)</option>
                  <option value="o3-mini">O3 Mini</option>
                  <option value="o1">O1</option>
                  <option value="o1-preview">O1 Preview</option>
                  <option value="o1-mini">O1 Mini</option>
                </optgroup>
                <optgroup label="GPT-4 Series (Legacy)">
                  <option value="gpt-4o">GPT-4o</option>
                  <option value="gpt-4o-mini">GPT-4o Mini</option>
                  <option value="gpt-4-turbo">GPT-4 Turbo</option>
                  <option value="gpt-4">GPT-4</option>
                  <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                </optgroup>
                <optgroup label="Google Gemini Models (2025)">
                  <option value="gemini-3-pro">Gemini 3 Pro (Latest - Most Intelligent)</option>
                  <option value="gemini-3-deep-think">Gemini 3 Deep Think (Complex Reasoning)</option>
                  <option value="gemini-1.5-pro">Gemini 1.5 Pro</option>
                  <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
                </optgroup>
                <optgroup label="Anthropic Claude Models">
                  <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</option>
                  <option value="claude-3-opus-20240229">Claude 3 Opus</option>
                  <option value="claude-3-sonnet-20240229">Claude 3 Sonnet</option>
                  <option value="claude-3-haiku-20240307">Claude 3 Haiku</option>
                </optgroup>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={updateMutation.isPending}>
            <Save className="h-4 w-4 mr-2" />
            {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </div>
    </div>
  );
}

interface ApiKeyInputProps {
  label: string;
  description: string;
  placeholder: string;
  value: string;
  isSet: boolean;
  onChange: (value: string) => void;
  onDelete: () => void;
}

function ApiKeyInput({ label, description, placeholder, value, isSet, onChange, onDelete }: ApiKeyInputProps) {
  const [showInput, setShowInput] = useState(false);

  if (isSet && !showInput) {
    return (
      <div>
        <label className="text-sm font-medium mb-2 block">{label}</label>
        <div className="flex items-center gap-3 p-3 border rounded-md bg-muted/50">
          <div className="flex-1 flex items-center gap-2">
            <Check className="h-4 w-4 text-green-500" />
            <Badge variant="secondary" className="bg-green-500/10 text-green-600 dark:text-green-400">
              Key Configured
            </Badge>
            <span className="text-xs text-muted-foreground">• Encrypted and secure</span>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowInput(true)}
            >
              Update Key
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => {
                if (confirm('Delete this API key? You will need to enter a new one.')) {
                  onDelete();
                  setShowInput(true);
                }
              }}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </div>
    );
  }

  return (
    <div>
      <label className="text-sm font-medium mb-2 block">{label}</label>
      <Input
        type="password"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      <p className="text-xs text-muted-foreground mt-1">
        {isSet ? 'Enter a new key to update' : description}
      </p>
    </div>
  );
}
