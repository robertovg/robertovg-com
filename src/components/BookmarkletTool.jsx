import React from 'react'

const emptyInspection = {
  decoded: '',
  metadata: null,
  metadataError: '',
  payloadSha: '',
  size: 0,
}

const pageInfoSample = `(() => {
  const description =
    document.querySelector('meta[name="description"]')?.getAttribute('content') ||
    'No description found'
  const meta = Array.from(document.querySelectorAll('meta'))
    .map(element => {
      const name = element.getAttribute('name') || element.getAttribute('property')
      const content = element.getAttribute('content')

      return name && content ? name + ': ' + content : ''
    })
    .filter(Boolean)
    .slice(0, 12)

  alert([
    'Name: ' + (document.title || 'Untitled'),
    'Description: ' + description,
    'Meta:',
    meta.length ? meta.join('\\n') : 'No metadata found',
    'Sample verifiable bookmarklet from https://robertovg.com/projects/verifiable-bookmarklets',
  ].join('\\n\\n'))
})()`

function normalizeSource(source) {
  return source.replace(/\r\n?/g, '\n').trim()
}

function minifySource(source) {
  return normalizeSource(source)
}

// encodeURIComponent leaves * untouched, but a raw * followed by / would close
// the metadata comment early, so it is escaped too.
function encodeBookmarkletValue(value) {
  return encodeURIComponent(value)
    .replace(/'/g, '%27')
    .replace(/"/g, '%22')
    .replace(/\*/g, '%2A')
}

function encodeBookmarkletBody(body) {
  return `javascript:${encodeURIComponent(body)}`
}

function createPayload(source) {
  return encodeBookmarkletBody(`(()=>{${minifySource(source)}})()`)
}

const METADATA_VERSION = 'v1.1'
const SUPPORTED_METADATA_VERSIONS = ['v1', 'v1.1']
const METADATA_PATTERN = /\/\*bm:v1(?:\.1)?;[^*]*\*\//
const METADATA_PATTERN_GLOBAL = new RegExp(METADATA_PATTERN.source, 'g')
const GIST_REVISION_PATTERN = /^[0-9a-f]{40}$/

// Format 1.1: rev is only emitted (and then mandatory) for Gist sources. Code
// mode and other URLs get bm:v1.1 without rev.
function createMetadata(sha, src, rev) {
  const fields = [`bm:${METADATA_VERSION}`, `sha=${sha}`]

  if (src) {
    fields.push(`src=${encodeBookmarkletValue(src)}`)
  }

  if (rev) {
    fields.push(`rev=${rev}`)
  }

  return `/*${fields.join(';')}*/`
}

function createBookmarklet(source, sha, src, rev) {
  return encodeBookmarkletBody(`(()=>{${createMetadata(sha, src, rev)}${minifySource(source)}})()`)
}

function decodeBookmarklet(bookmarklet) {
  const trimmed = bookmarklet.trim()
  const body = trimmed.indexOf('javascript:') === 0 ? trimmed.slice('javascript:'.length) : trimmed

  try {
    return {
      decoded: decodeURIComponent(body),
      error: '',
      hasScheme: trimmed.indexOf('javascript:') === 0,
    }
  } catch (error) {
    return {
      decoded: body,
      error: error.message,
      hasScheme: trimmed.indexOf('javascript:') === 0,
    }
  }
}

const GIST_REVISION_SEGMENT = /^[0-9a-f]{7,40}$/i

// Reads the parts of a Gist page URL (gist.github.com/<user>/<id>[/<revision>])
// or a Gist raw URL (gist.githubusercontent.com/<user>/<id>/raw[/<revision>][/<file>]).
// Returns null for anything that is not a Gist.
function parseGistUrl(value) {
  let parsed

  try {
    parsed = new URL(value)
  } catch (error) {
    return null
  }

  const path = parsed.pathname.split('/').filter(Boolean)

  if (parsed.hostname === 'gist.github.com') {
    if (!path[0] || !path[1]) {
      throw new Error('This is a Gist URL but it is missing the user and gist id.')
    }

    const revision = path[2] && GIST_REVISION_SEGMENT.test(path[2]) ? path[2] : ''

    return { user: path[0], id: path[1], revision, filename: '' }
  }

  if (parsed.hostname === 'gist.githubusercontent.com') {
    if (!path[0] || !path[1] || path[2] !== 'raw') {
      throw new Error(
        'Gist raw URLs look like https://gist.githubusercontent.com/<user>/<gist>/raw/<revision>',
      )
    }

    const hasRevision = Boolean(path[3] && GIST_REVISION_SEGMENT.test(path[3]))
    const filenameIndex = hasRevision ? 4 : 3

    return {
      user: path[0],
      id: path[1],
      revision: hasRevision ? path[3] : '',
      filename: path.slice(filenameIndex).join('/'),
    }
  }

  return null
}

// bm:v1.1 rules for rev: required when src is a Gist, it must be a full
// 40 character revision, and it must be the same revision the src URL is
// pinned to. Non-Gist sources carry no rev.
function validateRevisionField(metadata) {
  const gist = metadata.src ? parseGistUrl(metadata.src) : null

  if (metadata.rev && !GIST_REVISION_PATTERN.test(metadata.rev)) {
    return 'rev must be 40 lowercase hex characters.'
  }

  if (!gist) {
    return metadata.rev ? 'rev is only allowed when src is a Gist URL.' : ''
  }

  if (!metadata.rev) {
    return 'bm:v1.1 requires rev when src is a Gist URL.'
  }

  if (gist.revision.toLowerCase() !== metadata.rev) {
    return 'rev does not match the Gist revision pinned in src.'
  }

  return ''
}

function parseMetadata(decoded) {
  const matches = decoded.match(METADATA_PATTERN_GLOBAL)

  if (!matches) {
    return { metadata: null, error: '' }
  }

  if (matches.length !== 1) {
    return { metadata: null, error: 'More than one bm:v1 metadata block found.' }
  }

  const raw = matches[0].slice(2, -2)
  const parts = raw.split(';')
  const version = parts[0].indexOf('bm:') === 0 ? parts[0].slice('bm:'.length) : ''

  if (SUPPORTED_METADATA_VERSIONS.indexOf(version) === -1) {
    return { metadata: null, error: 'Metadata must start with bm:v1 or bm:v1.1.' }
  }

  const allowedKeys = version === 'v1' ? ['sha', 'src'] : ['sha', 'src', 'rev']
  const metadata = { bm: version, raw: matches[0] }
  const seen = {}

  for (let i = 1; i < parts.length; i += 1) {
    const part = parts[i]
    const separatorIndex = part.indexOf('=')

    if (!part || separatorIndex === -1) {
      return { metadata: null, error: 'Metadata contains a malformed field.' }
    }

    const key = part.slice(0, separatorIndex)
    const value = part.slice(separatorIndex + 1)

    if (allowedKeys.indexOf(key) === -1) {
      return { metadata: null, error: `Unknown metadata field: ${key}.` }
    }

    if (seen[key]) {
      return { metadata: null, error: `Duplicate metadata field: ${key}.` }
    }

    seen[key] = true

    try {
      metadata[key] = key === 'src' ? decodeURIComponent(value) : value
    } catch (error) {
      return { metadata: null, error: `Metadata field ${key} is not correctly encoded.` }
    }
  }

  if (!metadata.sha) {
    return { metadata: null, error: 'Missing sha field.' }
  }

  if (!/^[a-f0-9]{64}$/.test(metadata.sha)) {
    return { metadata: null, error: 'sha must be 64 lowercase hex characters.' }
  }

  if (metadata.src && !/^https?:\/\//.test(metadata.src)) {
    return { metadata: null, error: 'src must be an absolute http or https URL.' }
  }

  if (version === 'v1.1') {
    const revisionError = validateRevisionField(metadata)

    if (revisionError) {
      return { metadata: null, error: revisionError }
    }
  }

  return { metadata, error: '' }
}

function removeMetadata(decoded) {
  return decoded.replace(METADATA_PATTERN, '')
}

function getBookmarkletFromDrop(event) {
  const data = event.dataTransfer
  const values = [
    data.getData('application/x-verifiable-bookmarklet'),
    data.getData('text/plain'),
    data.getData('text/uri-list'),
    data.getData('text'),
  ]

  return (
    values.find(value => {
      const trimmedValue = value.trim()

      return trimmedValue.indexOf('javascript:') === 0
    }) || ''
  )
}

// Raw URL for one Gist revision. The filename is kept exactly as it was in the
// pasted URL (already encoded), so existing share links stay byte for byte the same.
function createGistRawUrl(gist, revision, filename) {
  const file = filename ? `/${filename}` : ''

  return `https://gist.githubusercontent.com/${gist.user}/${gist.id}/raw/${revision}${file}`
}

function shortRevision(revision) {
  return revision ? revision.slice(0, 7) : ''
}

function formatRevisionDate(value) {
  return value ? value.slice(0, 10) : ''
}

function validateSourceUrl(value) {
  const sourceUrl = value.trim()

  try {
    const parsed = new URL(sourceUrl)

    if (!/^https?:$/.test(parsed.protocol)) {
      throw new Error('Enter a valid absolute http or https URL.')
    }
  } catch (error) {
    throw new Error('Enter a valid absolute http or https URL.')
  }

  // Throws a readable error for malformed Gist URLs.
  parseGistUrl(sourceUrl)

  return sourceUrl
}

// Asks the public GitHub API which revisions a Gist has. It is called from the
// browser (the API sends Access-Control-Allow-Origin: *) and is limited to 60
// unauthenticated requests per hour per IP, so callers must handle failure.
function fetchGistInfo(gistId) {
  return fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
    headers: { Accept: 'application/vnd.github+json' },
  })
    .catch(() => {
      throw new Error('Could not reach the GitHub API.')
    })
    .then(response => {
      if (!response.ok) {
        const rateLimited =
          (response.status === 403 || response.status === 429) &&
          response.headers.get('x-ratelimit-remaining') === '0'

        throw new Error(
          rateLimited
            ? 'The GitHub API rate limit for your connection was reached (60 requests per hour).'
            : `The GitHub API answered HTTP ${response.status}.`,
        )
      }

      return response.json()
    })
    .then(data => {
      const history = (data && data.history) || []

      if (!history.length || !history[0].version) {
        throw new Error('The GitHub API did not return any Gist revision.')
      }

      const files = Object.keys(data.files || {}).map(name => data.files[name])

      return {
        latestRevision: history[0].version,
        latestDate: history[0].committed_at,
        revisions: history.map(entry => entry.version),
        latestBlobs: files
          .map(file => {
            const gist = file.raw_url ? parseGistUrl(file.raw_url) : null

            return gist ? gist.revision : ''
          })
          .filter(Boolean),
        filenames: files.map(file => file.filename),
      }
    })
}

function newerRevisionNotice(gist, revision, info) {
  return {
    message: `A newer revision of this Gist exists (${shortRevision(
      info.latestRevision,
    )}, ${formatRevisionDate(info.latestDate)}). This one stays pinned to ${shortRevision(
      revision,
    )}. Review the newer revision before switching to it.`,
    link: `https://gist.github.com/${gist.user}/${gist.id}/${info.latestRevision}`,
    linkLabel: 'View newer revision',
  }
}

// Turns any Gist URL into a raw URL pinned to a full revision, plus the
// revision itself for the rev metadata field.
// - Unpinned URL: resolved and pinned to the latest revision.
// - Pinned URL: kept as is. If there is a newer revision we only warn, we never
//   switch on our own.
// - GitHub API unavailable: the URL's own revision is used (with a warning);
//   without one there is no revision to pin, so we stop.
function resolveGistSource(sourceUrl, gist) {
  return fetchGistInfo(gist.id).then(
    info => {
      if (!gist.revision) {
        const filename =
          gist.filename ||
          (info.filenames.length === 1 ? encodeURIComponent(info.filenames[0]) : '')

        return {
          fetchUrl: createGistRawUrl(gist, info.latestRevision, filename),
          rev: info.latestRevision,
          latestRevision: info.latestRevision,
          notice: {
            message: [
              'This Gist URL was not pinned, so it was pinned to the latest revision',
              `(${shortRevision(info.latestRevision)}, ${formatRevisionDate(info.latestDate)}).`,
            ].join(' '),
          },
        }
      }

      const pinned = gist.revision.toLowerCase()
      const revision = info.revisions.filter(version => version.indexOf(pinned) === 0)[0]

      if (revision) {
        return {
          fetchUrl: createGistRawUrl(gist, revision, gist.filename),
          rev: revision,
          latestRevision: info.latestRevision,
          notice:
            revision === info.latestRevision ? null : newerRevisionNotice(gist, revision, info),
        }
      }

      // Raw links copied from the API point at a file blob, not a revision. When
      // that blob belongs to the latest revision, pin to that revision instead.
      if (info.latestBlobs.indexOf(pinned) !== -1) {
        return {
          fetchUrl: createGistRawUrl(gist, info.latestRevision, gist.filename),
          rev: info.latestRevision,
          latestRevision: info.latestRevision,
          notice: {
            message: [
              'This URL pointed at a file blob, so it was pinned to the Gist revision that',
              `contains it (${shortRevision(info.latestRevision)}).`,
            ].join(' '),
          },
        }
      }

      throw new Error(
        [
          `${shortRevision(pinned)} is not a revision of this Gist. Use the Gist URL of a revision`,
          '(https://gist.github.com/<user>/<gist>/<revision>) or the Gist URL without a revision.',
        ].join(' '),
      )
    },
    error => {
      if (!gist.revision || !GIST_REVISION_PATTERN.test(gist.revision.toLowerCase())) {
        throw new Error(
          [
            error.message,
            'The latest Gist revision could not be resolved.',
            'Paste a Gist URL pinned to a full revision, or try again later.',
          ].join(' '),
        )
      }

      const revision = gist.revision.toLowerCase()

      return {
        fetchUrl: createGistRawUrl(gist, revision, gist.filename),
        rev: revision,
        latestRevision: '',
        notice: {
          message: `${error.message} Using the revision in the URL (${shortRevision(
            revision,
          )}) without checking whether a newer one exists.`,
        },
      }
    },
  )
}

const HTML_SOURCE_START = /^\s*(<!doctype html|<html[\s>]|<\?xml)/i

// Checks that a fetched response actually looks like runnable JavaScript.
// It never executes the code: `new Function` only compiles it, so a bad or
// hostile source is rejected before it is turned into a bookmarklet.
function assertRunnableSource(source, contentType) {
  const trimmed = (source || '').trim()
  const mediaType = (contentType || '')
    .split(';')[0]
    .trim()
    .toLowerCase()

  if (!trimmed) {
    throw new Error('The source URL returned an empty response. There is no JavaScript to use.')
  }

  const looksLikeHtml = mediaType === 'text/html' || HTML_SOURCE_START.test(trimmed)

  if (looksLikeHtml) {
    throw new Error(
      'The URL returned an HTML page, not JavaScript source. Use the raw file URL (for Gists, the gist.githubusercontent.com/.../raw/... link).',
    )
  }

  if (
    mediaType === 'text/css' ||
    mediaType === 'application/json' ||
    mediaType === 'application/xml' ||
    mediaType === 'text/xml' ||
    mediaType === 'application/pdf' ||
    /^(image|audio|video)\//.test(mediaType)
  ) {
    throw new Error(`The URL returned ${mediaType}, not JavaScript source.`)
  }

  try {
    // Parse-only check: compiles the source as a function body without running it.
    // eslint-disable-next-line no-new, no-new-func
    new Function(trimmed)
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(
        `The fetched source is not valid JavaScript and cannot be run: ${error.message}`,
      )
    }
    // Non-syntax errors (for example a CSP that blocks eval) mean we could not
    // verify the syntax here; let the source through rather than false-flagging it.
  }

  return trimmed
}

function inferBookmarkletName(sourceUrl) {
  try {
    const parsed = new URL(sourceUrl)
    const path = parsed.pathname.split('/').filter(Boolean)
    let filename = path[path.length - 1] || ''

    for (let i = 0; i < 2; i += 1) {
      const decodedFilename = decodeURIComponent(filename)

      if (decodedFilename === filename) {
        break
      }

      filename = decodedFilename
    }

    return filename.replace(/\.[^/.]+$/, '')
  } catch (error) {
    return ''
  }
}

// A filename-less Gist raw URL ends in the revision hash (or "raw"), which is
// not a useful name. Detect that so we can fall back to reading the source.
function looksLikeGistRevision(name) {
  return !name || name === 'raw' || /^[0-9a-f]{7,40}$/i.test(name)
}

// Best-effort readable name pulled from a leading comment / heading in the
// source, for example "# Full Site to Markdown Extractor" -> that text.
function inferNameFromSource(source) {
  if (!source) {
    return ''
  }

  const lines = source.split('\n')

  for (let i = 0; i < lines.length && i < 25; i += 1) {
    const cleaned = lines[i]
      .replace(/^\s*\/\*+/, '')
      .replace(/\*+\/\s*$/, '')
      .replace(/^\s*\*+/, '')
      .replace(/^\s*\/\/+/, '')
      .replace(/^\s*#+\s*/, '')
      .trim()

    if (!cleaned || cleaned.length > 80) {
      continue
    }

    // Skip lines that look like actual code rather than a title.
    if (/[{};]|=>|\bfunction\b/.test(cleaned)) {
      continue
    }

    return cleaned
  }

  return ''
}

function getGistPageUrl(sourceUrl) {
  try {
    const parsed = new URL(sourceUrl)
    const path = parsed.pathname.split('/').filter(Boolean)

    if (parsed.hostname !== 'gist.githubusercontent.com' || path.length < 4 || path[2] !== 'raw') {
      return ''
    }

    return `https://gist.github.com/${path[0]}/${path[1]}/${path[3]}`
  } catch (error) {
    return ''
  }
}

function createShareUrl(sourceUrl) {
  if (typeof window === 'undefined') {
    return ''
  }

  const shareUrl = new URL(window.location.href)
  shareUrl.search = ''
  shareUrl.searchParams.set('src', sourceUrl)

  return shareUrl.toString()
}

function copyText(value) {
  if (typeof navigator === 'undefined' || !navigator.clipboard || !navigator.clipboard.writeText) {
    return Promise.reject(new Error('Clipboard access is not available in this browser.'))
  }

  return navigator.clipboard.writeText(value)
}

class BookmarkletTool extends React.Component {
  state = {
    inputMode: 'url',
    actionMode: 'generate',
    sourceCode: pageInfoSample,
    sourceUrl: '',
    bookmarklet: '',
    generatedBookmarklet: '',
    generatedSha: '',
    generatedMetadata: '',
    inspection: emptyInspection,
    status: '',
    statusType: '',
    notice: null,
    loading: false,
    bookmarkletName: 'Drag me to bookmarks',
    bookmarkletNameEdited: false,
    editingBookmarkletName: false,
    sharedSource: false,
    sourceLocked: false,
  }

  componentDidMount() {
    const sharedSource = new URLSearchParams(window.location.search).get('src')

    if (!sharedSource) {
      return
    }

    this.setState(
      {
        inputMode: 'url',
        sourceUrl: sharedSource,
        sharedSource: true,
        sourceLocked: true,
        actionMode: 'generate',
      },
      this.generate,
    )
  }

  getActiveSource = () => {
    const { inputMode, sourceCode, sourceUrl } = this.state

    if (inputMode === 'code') {
      return Promise.resolve({
        source: sourceCode,
        src: '',
        rev: '',
        latestRevision: '',
        notice: null,
      })
    }

    if (!sourceUrl.trim()) {
      return Promise.reject(new Error('Add a source URL first.'))
    }

    let validatedUrl
    let gist

    try {
      validatedUrl = validateSourceUrl(sourceUrl)
      gist = parseGistUrl(validatedUrl)
    } catch (error) {
      return Promise.reject(error)
    }

    const resolved = gist
      ? resolveGistSource(validatedUrl, gist)
      : Promise.resolve({ fetchUrl: validatedUrl, rev: '', latestRevision: '', notice: null })

    return resolved.then(({ fetchUrl, rev, latestRevision, notice }) =>
      this.fetchSource(fetchUrl).then(source => ({
        source,
        src: fetchUrl,
        rev,
        latestRevision,
        notice,
      })),
    )
  }

  fetchSource = fetchUrl =>
    fetch(fetchUrl)
      .then(response => {
        if (!response.ok) {
          throw new Error(
            `Could not fetch source URL. HTTP ${response.status} ${response.statusText}.`.trim(),
          )
        }

        const contentType = response.headers.get('content-type') || ''

        return response.text().then(source => assertRunnableSource(source, contentType))
      })
      .catch(error => {
        if (error.name === 'TypeError') {
          throw new Error(
            'Could not reach the source URL. The host may be offline or it blocked browser access (CORS). Use its raw URL or paste the source code instead.',
          )
        }

        throw error
      })

  sha256 = value => {
    if (
      typeof window === 'undefined' ||
      !window.crypto ||
      !window.crypto.subtle ||
      typeof TextEncoder === 'undefined'
    ) {
      return Promise.reject(new Error('SHA-256 needs a modern browser with crypto.subtle.'))
    }

    const bytes = new TextEncoder().encode(value)

    return window.crypto.subtle.digest('SHA-256', bytes).then(hash =>
      Array.from(new Uint8Array(hash))
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join(''),
    )
  }

  setInputMode = inputMode => {
    this.setState({ inputMode, status: '', statusType: '', notice: null }, () => {
      if (inputMode === 'code' && this.sourceCodeInput) {
        this.sourceCodeInput.focus()
        this.sourceCodeInput.select()
      }
    })
  }

  setActionMode = actionMode => {
    this.setState({ actionMode, status: '', statusType: '', notice: null })
  }

  finishBookmarkletNameEdit = () => {
    this.setState(previousState => ({
      bookmarkletName: previousState.bookmarkletName.trim() || 'Drag me to bookmarks',
      editingBookmarkletName: false,
    }))
  }

  handleBookmarkletNameKeyDown = event => {
    if (event.key === 'Enter') {
      this.finishBookmarkletNameEdit()
    }

    if (event.key === 'Escape') {
      this.setState({ editingBookmarkletName: false })
    }
  }

  generate = () => {
    this.setState({
      loading: true,
      status: '',
      statusType: '',
      notice: null,
      generatedBookmarklet: '',
      generatedSha: '',
      generatedMetadata: '',
      bookmarklet: '',
      inspection: emptyInspection,
    })

    Promise.resolve()
      .then(this.getActiveSource)
      .then(({ source, src, rev, notice }) => {
        const payload = createPayload(source)

        return this.sha256(payload).then(sha => {
          const bookmarklet = createBookmarklet(source, sha, src, rev)
          const metadata = createMetadata(sha, src, rev)
          let inferredName = this.state.bookmarkletName

          if (src && !this.state.bookmarkletNameEdited) {
            const urlName = inferBookmarkletName(src)
            const sourceName = looksLikeGistRevision(urlName) ? inferNameFromSource(source) : ''

            inferredName = sourceName || urlName || this.state.bookmarkletName
          }

          return this.inspectValue(bookmarklet).then(inspection => {
            const shareUrl = src ? createShareUrl(src) : ''

            if (shareUrl && typeof window !== 'undefined' && window.history.replaceState) {
              window.history.replaceState({}, '', shareUrl)
            }

            this.setState({
              bookmarklet,
              generatedBookmarklet: bookmarklet,
              generatedSha: sha,
              generatedMetadata: metadata,
              inspection,
              bookmarkletName: inferredName || this.state.bookmarkletName,
              sourceUrl: src || this.state.sourceUrl,
              sharedSource: src ? true : this.state.sharedSource,
              sourceLocked: src ? true : this.state.sourceLocked,
              notice,
              status:
                'Generated. Drag the link to your bookmarks bar, or copy the bookmarklet text.',
              statusType: 'success',
            })

            if (shareUrl) {
              copyText(shareUrl).then(
                () => this.setState({ status: 'Generated. Share URL copied to the clipboard.' }),
                () => undefined,
              )
            }
          })
        })
      })
      .catch(error => {
        this.setState({
          status: error.message,
          statusType: 'error',
          sourceLocked: false,
          sharedSource: false,
        })
      })
      .then(() => this.setState({ loading: false }))
  }

  inspectValue = bookmarklet => {
    if (!bookmarklet.trim()) {
      return Promise.resolve(emptyInspection)
    }

    const decodedBookmarklet = decodeBookmarklet(bookmarklet)
    const metadataResult = parseMetadata(decodedBookmarklet.decoded)
    const payloadBody = removeMetadata(decodedBookmarklet.decoded)
    const payload = decodedBookmarklet.hasScheme ? encodeBookmarkletBody(payloadBody) : payloadBody

    return this.sha256(payload).then(payloadSha => ({
      decoded: decodedBookmarklet.decoded,
      decodeError: decodedBookmarklet.error,
      metadata: metadataResult.metadata,
      metadataError: metadataResult.error,
      payloadSha,
      size: bookmarklet.length,
    }))
  }

  inspect = () => {
    const { bookmarklet } = this.state

    this.setState({ loading: true, status: '', statusType: '' })

    this.inspectValue(bookmarklet)
      .then(inspection => {
        this.setState({
          inspection,
          status: bookmarklet.trim()
            ? 'Inspected without executing the bookmarklet.'
            : 'Paste or drag a bookmarklet first.',
          statusType: bookmarklet.trim() ? '' : 'error',
        })
      })
      .catch(error => {
        this.setState({
          status: error.message,
          statusType: 'error',
        })
      })
      .then(() => this.setState({ loading: false }))
  }

  verify = () => {
    const { bookmarklet } = this.state

    this.setState({
      loading: true,
      status: '',
      statusType: '',
      notice: null,
      generatedBookmarklet: '',
      generatedSha: '',
      generatedMetadata: '',
      inspection: emptyInspection,
    })

    if (!bookmarklet.trim()) {
      this.setState({
        loading: false,
        status: 'Paste or drag a bookmarklet first.',
        statusType: 'error',
      })
      return
    }

    this.inspectValue(bookmarklet)
      .then(inspection => {
        if (!inspection.metadata || inspection.metadataError) {
          throw new Error(
            inspection.metadataError || 'This bookmarklet has no bm:v1 or bm:v1.1 metadata.',
          )
        }

        return Promise.resolve()
          .then(this.getActiveSource)
          .then(({ source, rev, latestRevision, notice }) =>
            this.sha256(createPayload(source)).then(expectedSha => ({
              expectedSha,
              inspection,
              rev,
              latestRevision,
              notice,
            })),
          )
      })
      .then(({ expectedSha, inspection, rev, latestRevision, notice }) => {
        const matches = expectedSha === inspection.metadata.sha
        const bookmarkletRev = inspection.metadata.rev || ''
        const gist = inspection.metadata.src ? parseGistUrl(inspection.metadata.src) : null
        let verifyNotice = notice

        // The bookmarklet itself may be pinned to an older revision than the
        // latest one, even when it is checked against that same old revision.
        if (bookmarkletRev && latestRevision && bookmarkletRev !== latestRevision && gist) {
          verifyNotice = {
            message: `This bookmarklet is pinned to Gist revision ${shortRevision(
              bookmarkletRev,
            )}, but a newer revision exists (${shortRevision(
              latestRevision,
            )}). Review it before regenerating.`,
            link: `https://gist.github.com/${gist.user}/${gist.id}/${latestRevision}`,
            linkLabel: 'View newer revision',
          }
        }

        let mismatchHint = ''

        if (!matches && bookmarkletRev && rev && bookmarkletRev !== rev) {
          mismatchHint = ` The bookmarklet was built from revision ${shortRevision(
            bookmarkletRev,
          )} and the source URL points at ${shortRevision(rev)}.`
        }

        this.setState({
          inspection,
          notice: verifyNotice,
          status: matches
            ? 'Bookmarklet matches the source.'
            : `Bookmarklet does not match the source.${mismatchHint}`,
          statusType: matches ? 'success' : 'error',
        })
      })
      .catch(error => {
        this.setState({
          status: error.message,
          statusType: 'error',
        })
      })
      .then(() => this.setState({ loading: false }))
  }

  handleDrop = event => {
    event.preventDefault()

    const bookmarklet = getBookmarkletFromDrop(event)

    if (bookmarklet) {
      this.setState({ bookmarklet }, this.inspect)
      return
    }

    this.setState({
      status:
        'The browser blocked this bookmarklet while dragging it. Copy the bookmarklet text and paste it here, or drag the generated link from this page.',
      statusType: 'error',
    })
  }

  clearBookmarklet = () => {
    this.setState({
      bookmarklet: '',
      generatedBookmarklet: '',
      generatedSha: '',
      generatedMetadata: '',
      inspection: emptyInspection,
      status: '',
      statusType: '',
      notice: null,
      bookmarkletName: 'Drag me to bookmarks',
      bookmarkletNameEdited: false,
      editingBookmarkletName: false,
      sourceUrl: '',
      sharedSource: false,
      sourceLocked: false,
    })
  }

  copyShareUrl = () => {
    const { sourceUrl } = this.state

    if (!sourceUrl) {
      this.setState({
        status: 'Generate from a source URL before copying a share URL.',
        statusType: 'error',
      })
      return
    }

    copyText(createShareUrl(sourceUrl)).then(
      () => this.setState({ status: 'Share URL copied to the clipboard.', statusType: 'success' }),
      error => this.setState({ status: error.message, statusType: 'error' }),
    )
  }

  renderMetadata() {
    const { inspection, generatedSha, generatedMetadata } = this.state
    const metadata = inspection.metadata
    const sourceUrl = metadata && metadata.src
    const gistPageUrl = sourceUrl ? getGistPageUrl(sourceUrl) : ''

    return (
      <div className="metaGrid">
        <strong>Format</strong>
        <span className="mono">{metadata ? `bm:${metadata.bm}` : 'None'}</span>
        <strong>SHA</strong>
        <span className="mono">
          {(metadata && metadata.sha) || generatedSha || 'Not generated yet'}
        </span>
        <strong>Source</strong>
        <span className="sourceValue">
          <span className="mono">{sourceUrl || 'Manual source'}</span>
          {gistPageUrl ? (
            <a href={gistPageUrl} target="_blank" rel="noopener noreferrer">
              View Gist
            </a>
          ) : null}
        </span>
        {metadata && metadata.rev ? <strong>Revision</strong> : null}
        {metadata && metadata.rev ? <span className="mono">{metadata.rev}</span> : null}
        <strong>Metadata</strong>
        <span className="mono">{(metadata && metadata.raw) || generatedMetadata || 'None'}</span>
        <strong>Size</strong>
        <span>{inspection.size ? `${inspection.size} chars` : 'No bookmarklet yet'}</span>
      </div>
    )
  }

  render() {
    const {
      inputMode,
      actionMode,
      sourceCode,
      sourceUrl,
      bookmarklet,
      generatedBookmarklet,
      inspection,
      status,
      statusType,
      notice,
      loading,
      bookmarkletName,
      bookmarkletNameEdited,
      editingBookmarkletName,
      sharedSource,
      sourceLocked,
    } = this.state

    return (
      <section className="tool">
        <div className="panel">
          <div className="panelHeader">
            <h2>Source</h2>
            <div className="segmented" aria-label="Source input mode">
              <button
                className={inputMode === 'code' ? 'active' : ''}
                type="button"
                onClick={() => this.setInputMode('code')}
              >
                Code
              </button>
              <button
                className={inputMode === 'url' ? 'active' : ''}
                type="button"
                onClick={() => this.setInputMode('url')}
              >
                URL
              </button>
            </div>
          </div>

          {inputMode === 'url' ? (
            <div className="field">
              <label htmlFor="source-url">Raw JavaScript URL</label>
              <input
                id="source-url"
                value={sourceUrl}
                placeholder="https://example.com/bookmarklet.js or a raw Gist URL"
                disabled={sourceLocked}
                onChange={event => this.setState({ sourceUrl: event.target.value })}
              />
              {sharedSource ? (
                <p className="sharedNotice">
                  This source was shared with this page, so the URL was loaded automatically.
                </p>
              ) : null}
            </div>
          ) : (
            <div className="field">
              <label htmlFor="source-code">JavaScript source</label>
              <textarea
                id="source-code"
                ref={element => {
                  this.sourceCodeInput = element
                }}
                value={sourceCode}
                spellCheck="false"
                onChange={event => this.setState({ sourceCode: event.target.value })}
              />
            </div>
          )}

          <div className="actions">
            <div className="segmented" aria-label="Bookmarklet action">
              <button
                className={actionMode === 'generate' ? 'active' : ''}
                type="button"
                onClick={() => this.setActionMode('generate')}
              >
                Generate
              </button>
              <button
                className={actionMode === 'verify' ? 'active' : ''}
                type="button"
                onClick={() => this.setActionMode('verify')}
              >
                Verify
              </button>
            </div>
            <button
              className="button"
              type="button"
              disabled={loading}
              onClick={actionMode === 'generate' ? this.generate : this.verify}
            >
              {actionMode === 'generate' ? 'Generate bookmarklet' : 'Verify source'}
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="panelHeader">
            <h2>Bookmarklet</h2>
          </div>

          {generatedBookmarklet ? (
            <div className="bookmarkletRow">
              {editingBookmarkletName ? (
                <input
                  className="bookmarkletNameInput"
                  aria-label="Bookmarklet name"
                  autoFocus
                  value={bookmarkletName}
                  onChange={event =>
                    this.setState({
                      bookmarkletName: event.target.value,
                      bookmarkletNameEdited: true,
                    })
                  }
                  onBlur={this.finishBookmarkletNameEdit}
                  onKeyDown={this.handleBookmarkletNameKeyDown}
                />
              ) : (
                <a
                  className="bookmarkletLink"
                  ref={element => {
                    // React does not render "javascript:" URLs, so the link is set by hand.
                    if (element) element.setAttribute('href', generatedBookmarklet)
                  }}
                  title={bookmarkletName}
                  draggable="true"
                >
                  {bookmarkletName}
                </a>
              )}
              <button
                className="editNameButton"
                type="button"
                aria-label="Edit bookmarklet name"
                title="Edit bookmarklet name"
                onClick={() =>
                  this.setState({ editingBookmarkletName: true, bookmarkletNameEdited: true })
                }
              >
                <span aria-hidden="true">✎</span>
              </button>
            </div>
          ) : null}

          <div
            className="dropZone"
            onDrop={this.handleDrop}
            onDragOver={event => event.preventDefault()}
          >
            <label htmlFor="bookmarklet">Paste or drop a bookmarklet</label>
            <textarea
              id="bookmarklet"
              value={bookmarklet}
              spellCheck="false"
              placeholder="javascript:(()=>{/*bm:v1.1;sha=...*/alert('hi')})()"
              onChange={event => this.setState({ bookmarklet: event.target.value })}
            />
          </div>

          <div className="actions bookmarkletActions">
            <button className="button" type="button" disabled={loading} onClick={this.inspect}>
              Inspect
            </button>
            <button
              className="button"
              type="button"
              disabled={loading || (!bookmarklet && !generatedBookmarklet && !sharedSource)}
              onClick={this.clearBookmarklet}
            >
              Clear
            </button>
            <button
              className="button"
              type="button"
              disabled={loading || !generatedBookmarklet || !sourceUrl}
              onClick={this.copyShareUrl}
            >
              Copy share URL
            </button>
          </div>

          {status ? <p className={`status ${statusType}`}>{status}</p> : null}

          {notice ? (
            <p className="status warning">
              {notice.message}
              {notice.link ? (
                <a href={notice.link} target="_blank" rel="noopener noreferrer">
                  {notice.linkLabel || 'View on GitHub'}
                </a>
              ) : null}
            </p>
          ) : null}

          {this.renderMetadata()}

          {inspection.metadataError ? (
            <p className="status error">{inspection.metadataError}</p>
          ) : null}
          {inspection.decodeError ? (
            <p className="status error">Decode warning: {inspection.decodeError}</p>
          ) : null}

          <details>
            <summary>Decoded JavaScript</summary>
            <textarea readOnly value={inspection.decoded || ''} spellCheck="false" />
          </details>
        </div>
      </section>
    )
  }
}

export default BookmarkletTool
