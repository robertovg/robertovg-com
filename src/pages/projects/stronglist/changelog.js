import React from 'react'
import Helmet from 'react-helmet'
import Link from 'gatsby-link'
import LanguageNav, { StrongListDocument } from '../../../components/StrongListDocument'

const ChangelogPage = () => (
  <StrongListDocument>
    <Helmet
      title="StrongList updates - Roberto Vázquez González Site"
      meta={[
        {
          name: 'description',
          content: 'What changed in each version of the StrongList iOS app. English and Spanish.',
        },
      ]}
    />
    <h2 className="general__pageTitle">StrongList updates</h2>
    <LanguageNav />

    <section id="en" lang="en">
      <h1>StrongList updates</h1>
      <p>
        What changed in each version, in plain words. Back to{' '}
        <Link to="/projects/stronglist/">StrongList</Link>.
      </p>

      <h2>Version 1.2</h2>
      <p>StrongList 1.2 is about training your way and trusting your data.</p>
      <h3>New</h3>
      <ul>
        <li>
          A different weight for every set. Log a different weight on each set while you train or
          when you edit a past session, and plan each set's target weight in the plan editor.
          History shows ranges like 60&ndash;70 kg, and volume counts every set.
        </li>
        <li>
          iCloud sync you can see. Settings &rsaquo; iCloud shows when your last sync was, with a
          Sync now button. Pull down on Progress to refresh, and a clear notice tells you when a
          device needs an update.
        </li>
        <li>
          Safer sync. A device that is out of date no longer overwrites newer data or drops
          sessions.
        </li>
        <li>New machine exercises with illustrations, and refreshed exercise images.</li>
        <li>Plan import with AI now works with single-line pastes.</li>
        <li>
          Smarter exercise recognition when you import a plan with AI, with more exercises in the
          catalog.
        </li>
        <li>
          Picks up where you left off. Adding an exercise you have done before fills in the weight,
          reps and sets from last time, in a session or in a plan.
        </li>
        <li>
          Create a custom exercise right from the exercise search: type the name and tap Create.
        </li>
        <li>
          Finished a workout by mistake? Reopen it from Progress and keep training in the same
          session.
        </li>
      </ul>
      <h3>Fixed</h3>
      <ul>
        <li>The exercise list no longer shows exercises that only appear in archived plans.</li>
      </ul>

      <h2>Version 1.1</h2>
      <h3>New</h3>
      <ul>
        <li>
          Charts for every exercise. Tap an exercise in Progress to see your weight and reps over
          time. Cardio and mobility chart time, plus distance and level when you log them. Choose a
          month, three months, a year or everything.
        </li>
        <li>
          What changed, at a glance. Each row in Progress shows a small coloured percentage for each
          figure that changed: against the previous session or, in Week and Month, against the
          previous period. Week and Month list each exercise once, with its best session.
        </li>
        <li>
          Training calendar. Swipe left in Progress to see your year as a calendar, coloured by the
          sessions on each day, with the days trained this year and your current streak. Tap a day
          to open that session.
        </li>
        <li>
          Level for cardio and mobility. Log the machine level (bike, elliptical) next to time and
          distance, and set it as a target in your plan if you like.
        </li>
        <li>
          Add an exercise just for today. During a workout, add an extra exercise to the current
          session without changing your plan. It is saved in your history like any other.
        </li>
        <li>
          Machine numbers everywhere. If a gym has numbered machines, the number now shows next to
          the exercise in your plan, the exercise list, during the workout, in Progress and on the
          Lock Screen.
        </li>
      </ul>
      <h3>Improved</h3>
      <ul>
        <li>
          Better exercise search. It filters as you type, ignores accents and capitals, matches
          words in any order, and finds exercises by their English or Spanish name.
        </li>
      </ul>
      <h3>Fixed</h3>
      <ul>
        <li>
          Exercises created by importing a routine, when their name was not in the catalog, could
          not be picked again when adding exercises. They now appear in the list and in search.
        </li>
        <li>
          Picking an exercise you already have reuses it instead of creating a copy, and Progress
          joins the history of the same exercise written differently (capitals, accents, English or
          Spanish).
        </li>
        <li>
          Editing a past session lists its exercises in the same order as the workout and Progress.
        </li>
      </ul>

      <h2>Version 1.0</h2>
      <p>November 6, 2026. First release on the App Store.</p>
    </section>

    <section id="es" lang="es">
      <h1>Novedades de StrongList</h1>
      <p>
        Qué cambia en cada versión, sin rodeos. Volver a{' '}
        <Link to="/projects/stronglist/">StrongList</Link>.
      </p>

      <h2>Versión 1.2</h2>
      <p>StrongList 1.2 va de entrenar a tu manera y fiarte de tus datos.</p>
      <h3>Nuevo</h3>
      <ul>
        <li>
          Un peso distinto en cada serie. Apunta un peso diferente en cada serie mientras entrenas
          o al editar una sesión pasada, y fija el peso objetivo de cada serie en el editor del
          plan. El historial muestra rangos como 60&ndash;70 kg y el volumen cuenta todas las
          series.
        </li>
        <li>
          Sincronización con iCloud que puedes ver. Ajustes &rsaquo; iCloud te dice cuándo fue la
          última sincronización, con el botón Sincronizar ahora. Desliza hacia abajo en Progreso
          para actualizar, y un aviso claro te dice cuándo un dispositivo necesita actualizarse.
        </li>
        <li>
          Sincronización más segura. Un dispositivo desactualizado ya no pisa datos más nuevos ni
          pierde sesiones.
        </li>
        <li>
          Nuevos ejercicios de máquina con ilustraciones, y imágenes de ejercicios renovadas.
        </li>
        <li>
          La importación de planes con IA funciona ahora con textos pegados en una sola línea.
        </li>
        <li>
          Mejor reconocimiento de ejercicios al importar un plan con IA, con más ejercicios en el
          catálogo.
        </li>
        <li>
          Retoma donde lo dejaste. Al añadir un ejercicio que ya has hecho, se rellenan el peso,
          las repeticiones y las series de la última vez, en una sesión o en un plan.
        </li>
        <li>
          Crea un ejercicio personalizado desde el buscador de ejercicios: escribe el nombre y toca
          Crear.
        </li>
        <li>
          ¿Terminaste un entreno por error? Reábrelo desde Progreso y sigue entrenando en la misma
          sesión.
        </li>
      </ul>
      <h3>Corregido</h3>
      <ul>
        <li>
          La lista de ejercicios ya no enseña los que solo aparecen en planes archivados.
        </li>
      </ul>

      <h2>Versión 1.1</h2>
      <h3>Nuevo</h3>
      <ul>
        <li>
          Gráficas por ejercicio. Toca un ejercicio en Progreso para ver tu peso y tus repeticiones
          a lo largo del tiempo. En cardio y movilidad, el tiempo, y también la distancia y el nivel
          si los apuntas. Elige un mes, tres meses, un año o todo.
        </li>
        <li>
          Qué ha cambiado, de un vistazo. Cada fila de Progreso muestra un pequeño porcentaje de
          color por cada dato que ha cambiado: frente a la sesión anterior o, en Semana y Mes,
          frente al periodo anterior. Semana y Mes muestran cada ejercicio una vez, con su mejor
          sesión.
        </li>
        <li>
          Calendario de entrenos. Desliza a la izquierda en Progreso para ver tu año en un
          calendario, coloreado según las sesiones de cada día, con los días entrenados este año y
          tu racha actual. Toca un día para abrir esa sesión.
        </li>
        <li>
          Nivel en cardio y movilidad. Apunta el nivel de la máquina (bici, elíptica) junto al
          tiempo y la distancia, y ponlo como objetivo en el plan si quieres.
        </li>
        <li>
          Añade un ejercicio solo para hoy. Durante un entrenamiento, añade un ejercicio extra a la
          sesión actual sin cambiar tu plan. Se guarda en tu historial como cualquier otro.
        </li>
        <li>
          Números de máquina en todas partes. Si un gimnasio tiene máquinas numeradas, el número
          aparece junto al ejercicio en tu plan, en la lista de ejercicios, durante el
          entrenamiento, en Progreso y en la pantalla de bloqueo.
        </li>
      </ul>
      <h3>Mejorado</h3>
      <ul>
        <li>
          Mejor búsqueda de ejercicios. Filtra mientras escribes, ignora acentos y mayúsculas,
          encuentra las palabras en cualquier orden y busca por el nombre en español o en inglés.
        </li>
      </ul>
      <h3>Corregido</h3>
      <ul>
        <li>
          Los ejercicios creados al importar una rutina, cuando su nombre no estaba en el catálogo,
          no se podían volver a elegir al añadir ejercicios. Ahora aparecen en la lista y en la
          búsqueda.
        </li>
        <li>
          Elegir un ejercicio que ya tienes lo reutiliza en lugar de crear una copia, y Progreso
          junta el historial del mismo ejercicio escrito de otra forma (mayúsculas, acentos, español
          o inglés).
        </li>
        <li>
          Al editar una sesión pasada, sus ejercicios salen en el mismo orden que en el
          entrenamiento y en Progreso.
        </li>
      </ul>

      <h2>Versión 1.0</h2>
      <p>6 de noviembre de 2026. Primera versión en el App Store.</p>
    </section>
  </StrongListDocument>
)

export default ChangelogPage
