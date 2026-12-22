{{- define "app.nom" -}}
{{ .Values.application }}-{{ .Chart.Name }}
{{- end }}

{{- define "app.selecteur" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/part-of: {{ .Values.application }}
{{- end }}

{{- define "app.labels" -}}
{{ include "app.selecteur" . }}
app.kubernetes.io/version: {{ .Values.image.tag | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
# Relie les pods au composant du catalogue Backstage
backstage.io/kubernetes-id: {{ include "app.nom" . }}
{{- end }}
