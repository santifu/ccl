# Cognitive Contribution Label (CCL)

*Declara cómo has colaborado con la IA en tu proceso creativo.*

[![CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/)

**[→ Haz tu etiqueta](https://santifu.github.io/ccl)** · [Galería](https://santifu.github.io/ccl/galeria.html) · [Resumen](https://santifu.github.io/ccl/resumen.html) · [Skill](https://santifu.github.io/ccl/skill.html)

> **In English:** the CCL is a self-assessment tool to publicly declare how you collaborated with AI in your creative process. The site is available in Spanish, Catalan, English, French and German (translations made with AI; report errors in [GitHub issues](https://github.com/santifu/ccl/issues)).

---

## Qué es

El CCL es una etiqueta que rellenas tú para contar cómo trabajaste con la IA en un proyecto: un trabajo de clase, un informe, un prototipo, una app. Está inspirada en los códigos de las licencias Creative Commons.

**No es** un detector de IA, ni una nota, ni una certificación. Recoge tu percepción del proceso; no la mide ni la verifica.

Mira tu proceso de dos maneras:

- **La IA en tu proceso.** En cada parte del trabajo, cuánto del resultado viene de la IA, de 0 a 4.
- **Lo que viene de tu experiencia.** Seis aspectos y cuánto pesó cada uno, de 0 a 4.

## Esquema v3

### La IA en tu proceso

| Código | Parte (making, digital, otro) | Trabajo escrito |
|---|---|---|
| R | Investigación y referencias | Búsqueda de información y fuentes |
| I | Ideación | Ideas y enfoque |
| D | Diseño | Estructura del trabajo |
| C | Programación | Datos, gráficos o herramientas digitales |
| P | Prototipado o proceso de fabricación | Pieza física o maqueta |
| O | Documentación | Redacción |
| M | Gestión | Organización y planificación |
| F | Reflexión | Reflexión |

| Nivel | |
|---|---|
| 0 | Creo que no usé IA en esta parte. |
| 1 | La consulté para entender o informarme; el resultado es mío. |
| 2 | Usé sus ideas o sugerencias, pero las transformé mucho. |
| 3 | Conservé buena parte de lo que dio, con retoques. |
| 4 | La IA produjo el resultado; yo lo revisé. |

Una parte que no existe en el trabajo queda como **«no aplica» (–)**, que no es lo mismo que «sin IA».

### Lo que viene de tu experiencia

«¿Cuánto pesó esto en tu trabajo?», de 0 («no intervino») a 4 («fue central»). Nadie aporta las seis: un 0 es normal.

| Código | Dimensión |
|---|---|
| E | Vivencia personal |
| L | Saber local |
| R | Personas y comunidad (lo que aportaron otras personas) |
| B | Cuerpo y hacer |
| K | Riesgo asumido |
| J | Juicio |

### El código

```
CCL v3 · IA R2 I0 D1 C– P– O3 M0 F0 · EXP E1 L3 R3 B0 K1 J2
```

Van todos los valores, también los 0. «–» marca lo que no aplica. Las etiquetas v2.0 siguen siendo válidas como v2.0; sus escalas eran otras y no se comparan número a número con las v3.

## Privacidad

- Descargar la etiqueta no guarda nada.
- Registrar la guarda y la muestra **anónima** en la galería. El título, la descripción y la web solo se muestran si la persona marca la casilla, y después de revisarlos.
- El texto final no se publica nunca. El nombre no se guarda nunca.

## Archivos

```
ccl/
├── index.html         # Portada y generador v3
├── galeria.html       # Galería de etiquetas registradas
├── resumen.html       # Cómo se reparten las etiquetas (nube por tipo de trabajo)
├── skill.html         # Página de la skill
├── study.html         # «Por qué»: evidencia, teoría, comparación y límites
├── i18n_v3.js         # Idiomas: elige el idioma y pone los textos
├── lang/              # Textos por idioma: es (original), ca, en, fr, de
├── styles_v3.css      # Estilos comunes
├── ccl_core.js        # Esquema, etiqueta y código (común a todas las páginas)
├── script_v3.js       # Recorrido del generador
├── pages_v3.js        # Galería y resumen
├── appscript_v3.gs    # Google Apps Script: guarda las etiquetas y da los datos agregados
├── ccl-v3.skill       # Skill para Claude (también como ccl-v3.zip)
├── config.example.js  # Para probar en local contra una hoja de pruebas
└── README.md
```

## Backend (Google Sheets)

1. En la hoja, abre **Extensiones › Apps Script** y pega `appscript_v3.gs`.
2. **Implementar › Gestionar implementaciones**, edita la implementación actual y elige **Versión nueva**. Así la URL no cambia.
3. Las columnas nuevas se añaden solas al final con la primera etiqueta v3. Las antiguas no se mueven.
4. Para que el título y la descripción de una etiqueta se vean en la galería, marca su casilla **Reviewed** con una «x».

En local (localhost) la web **no envía nada** a la hoja: el registro solo aparece en la consola. Para probar contra una hoja de pruebas, copia `config.example.js` como `config.js` y pon la URL de ese Apps Script.

## Licencia y autoría

[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Creado originalmente por [Santi Fuentemilla](https://github.com/santifu) en [Fab Lab Barcelona](https://fablabbcn.org/).

Esta herramienta: `CCL v3 · IA R2 I1 D3 C4 P2 O2 M0 F0 · EXP E4 L3 R2 B0 K1 J3 · CCL-2026-90X2Y6`
